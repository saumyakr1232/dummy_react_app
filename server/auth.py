"""Azure Entra ID access-token validation for FastAPI.

Performs *full* JWKS validation of the bearer token:
  - downloads the tenant's public signing keys (JWKS) from the OIDC metadata,
  - verifies the RS256 signature using the key matching the token's `kid`,
  - verifies the `aud` (audience) and `iss` (issuer) claims,
  - exposes a dependency factory that enforces security-group membership
    via the `groups` claim.

The JWKS is cached in memory and refreshed if an unknown `kid` is seen
(keys are rotated by Azure periodically).
"""

import os
import time

import httpx
import jwt
from fastapi import Depends, HTTPException, status
from typing import Optional

from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

TENANT_ID = os.environ.get("AZURE_TENANT_ID", "")
API_AUDIENCE = os.environ.get("API_AUDIENCE", "")

# Azure Entra ID v2.0 endpoints for this tenant.
OIDC_CONFIG_URL = (
    f"https://login.microsoftonline.com/{TENANT_ID}/v2.0/.well-known/openid-configuration"
)
# Access tokens come in two flavours depending on the API app's
# `requestedAccessTokenVersion`. Custom APIs default to v1.0 tokens, so accept
# both issuers:
#   v2.0 -> https://login.microsoftonline.com/<tid>/v2.0
#   v1.0 -> https://sts.windows.net/<tid>/
VALID_ISSUERS = {
    f"https://login.microsoftonline.com/{TENANT_ID}/v2.0",
    f"https://sts.windows.net/{TENANT_ID}/",
}

# Cache the JWKS (signing keys) so we don't fetch on every request.
_JWKS_CACHE: dict = {"keys": {}, "fetched_at": 0.0}
_JWKS_TTL_SECONDS = 3600

# auto_error=False so a missing header yields our own 401 (not HTTPBearer's 403).
bearer_scheme = HTTPBearer(auto_error=False)

# RFC 6750 §3: a stable phrase clients can detect to decide whether a 401 is
# worth retrying after a token refresh. Only expiry is treated as recoverable —
# audience/issuer/signature failures are configuration bugs that a refresh will
# not fix, so they are surfaced immediately.
EXPIRED_DESCRIPTION = "The access token has expired"


def _www_authenticate(error: Optional[str] = None, description: Optional[str] = None) -> str:
    """Build an RFC 6750 WWW-Authenticate header value."""
    params = []
    if error:
        params.append(f'error="{error}"')
    if description:
        params.append(f'error_description="{description.replace(chr(34), chr(39))}"')
    return "Bearer " + ", ".join(params) if params else "Bearer"


def _invalid_token(detail: str, description: Optional[str] = None) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": _www_authenticate("invalid_token", description or detail)},
    )


async def _fetch_jwks() -> dict:
    """Fetch the JWKS, keyed by `kid`, from the tenant's OIDC metadata."""
    async with httpx.AsyncClient(timeout=10.0) as client:
        oidc = (await client.get(OIDC_CONFIG_URL)).json()
        jwks_uri = oidc.get("jwks_uri")
        if not jwks_uri:
            # Usually a misconfigured AZURE_TENANT_ID: the OIDC metadata endpoint
            # returned an error document instead of the discovery config.
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=(
                    "Could not load OIDC metadata (no jwks_uri). "
                    "Check AZURE_TENANT_ID in server/.env. "
                    f"Endpoint said: {oidc.get('error_description') or oidc}"
                ),
            )
        jwks = (await client.get(jwks_uri)).json()

    keys = {}
    for key in jwks.get("keys", []):
        keys[key["kid"]] = jwt.algorithms.RSAAlgorithm.from_jwk(key)
    _JWKS_CACHE["keys"] = keys
    _JWKS_CACHE["fetched_at"] = time.time()
    return keys


async def _get_signing_key(kid: str):
    """Return the public key for `kid`, refreshing the cache on a miss."""
    cache_fresh = (time.time() - _JWKS_CACHE["fetched_at"]) < _JWKS_TTL_SECONDS
    keys = _JWKS_CACHE["keys"]
    if keys and cache_fresh and kid in keys:
        return keys[kid]

    # Cache stale, empty, or this kid is unknown -> refresh once.
    keys = await _fetch_jwks()
    if kid not in keys:
        raise _invalid_token("Token signed with an unknown key (kid not found in JWKS).")
    return keys[kid]


async def verify_token(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    """FastAPI dependency: validate the bearer token and return its claims."""
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Missing bearer token.",
            headers={"WWW-Authenticate": "Bearer"},
        )
    token = credentials.credentials
    try:
        header = jwt.get_unverified_header(token)
    except jwt.PyJWTError as exc:
        raise _invalid_token(f"Malformed token header: {exc}")

    kid = header.get("kid")
    if not kid:
        raise _invalid_token("Token header missing 'kid'.")

    signing_key = await _get_signing_key(kid)

    try:
        # Verify signature + audience + expiry. Issuer is checked manually below
        # so we can accept both the v1.0 and v2.0 issuer formats.
        claims = jwt.decode(
            token,
            key=signing_key,
            algorithms=["RS256"],
            audience=API_AUDIENCE,
            options={"verify_iss": False},
        )
    except jwt.ExpiredSignatureError:
        # Recoverable: the client can refresh the token and retry.
        raise _invalid_token("Token has expired.", description=EXPIRED_DESCRIPTION)
    except jwt.InvalidAudienceError:
        raise _invalid_token("Token audience does not match API_AUDIENCE.")
    except jwt.PyJWTError as exc:
        raise _invalid_token(f"Token validation failed: {exc}")

    if claims.get("iss") not in VALID_ISSUERS:
        raise _invalid_token(f"Token issuer is not trusted: {claims.get('iss')}")

    return claims


def require_group(group_id: str):
    """Dependency factory: require the token's `groups` claim to include `group_id`."""

    async def _checker(claims: dict = Depends(verify_token)) -> dict:
        groups = claims.get("groups", [])
        if group_id not in groups:
            # 403 with insufficient_scope (RFC 6750): the token is valid but lacks
            # the required authorization. Never retry-able — refreshing the token
            # yields the same group membership.
            if "_claim_names" in claims:
                # Too many groups for the token; Azure sends `_claim_names`/
                # `_claim_sources` and expects a Microsoft Graph lookup instead.
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=(
                        "Groups overage: the token does not embed group ids. "
                        "Query Microsoft Graph for group membership instead."
                    ),
                    headers={
                        "WWW-Authenticate": _www_authenticate(
                            "insufficient_scope", "Groups overage"
                        )
                    },
                )
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You are not a member of the required group.",
                headers={
                    "WWW-Authenticate": _www_authenticate(
                        "insufficient_scope", "Missing required group membership"
                    )
                },
            )
        return claims

    return _checker
