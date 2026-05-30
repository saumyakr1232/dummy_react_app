"""Dummy FastAPI server demonstrating public and Entra-ID-authorized endpoints.

Endpoints:
  GET /api/health      - liveness, no auth
  GET /api/public      - dummy data, no auth
  GET /api/me          - any authenticated user; echoes the validated token claims
  GET /api/user/data   - requires membership in USER_GROUP_ID
  GET /api/admin/data  - requires membership in ADMIN_GROUP_ID
"""

import os

from dotenv import load_dotenv
from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

# Import after load_dotenv so auth.py reads the env vars.
from auth import require_group, verify_token  # noqa: E402

ADMIN_GROUP_ID = os.environ.get("ADMIN_GROUP_ID", "")
USER_GROUP_ID = os.environ.get("USER_GROUP_ID", "")
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "ALLOWED_ORIGINS", "http://localhost:5173,http://localhost:5174"
    ).split(",")
    if o.strip()
]

# --- Application Performance Monitoring (Azure Monitor / App Insights) ---
# The Azure Monitor OpenTelemetry distro auto-instruments FastAPI (incoming
# request timings, status codes, exceptions) plus outgoing HTTP and logs, and
# ships them to Application Insights. MUST run before `FastAPI()` is created so
# the instrumentation can wrap the app. It's a no-op when the connection string
# is absent (local dev), mirroring the frontend's "disabled if unset" behaviour.
if os.environ.get("APPLICATIONINSIGHTS_CONNECTION_STRING"):
    from azure.monitor.opentelemetry import configure_azure_monitor

    configure_azure_monitor()  # reads APPLICATIONINSIGHTS_CONNECTION_STRING

app = FastAPI(title="Azure SSO Demo API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    # Let the browser read the challenge header so the SPA can decide whether a
    # 401 is a recoverable token expiry (retry) or a hard rejection (surface).
    expose_headers=["WWW-Authenticate"],
)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/public")
async def public():
    """No authentication required."""
    return {
        "message": "This is public data — no token needed.",
        "items": [
            {"id": 1, "name": "Public Widget", "price": 9.99},
            {"id": 2, "name": "Public Gadget", "price": 14.50},
            {"id": 3, "name": "Public Gizmo", "price": 4.25},
        ],
    }


@app.get("/api/me")
async def me(claims: dict = Depends(verify_token)):
    """Any authenticated user. Echoes the token claims the server validated."""
    return {
        "message": "Token validated successfully by the API (JWKS signature check passed).",
        "name": claims.get("name"),
        "preferred_username": claims.get("preferred_username"),
        "oid": claims.get("oid"),
        "tenant_id": claims.get("tid"),
        "audience": claims.get("aud"),
        "issuer": claims.get("iss"),
        "issued_at": claims.get("iat"),
        "expires_at": claims.get("exp"),
        "scopes": claims.get("scp"),
        "groups": claims.get("groups", []),
    }


@app.get("/api/user/data")
async def user_data(claims: dict = Depends(require_group(USER_GROUP_ID))):
    """Requires membership in the 'user' security group."""
    return {
        "message": "Authorized: you are a member of the USER group.",
        "user": claims.get("name"),
        "dashboard": {
            "tasks_assigned": 7,
            "tasks_completed": 4,
            "next_deadline": "2026-06-15",
        },
    }


@app.get("/api/admin/data")
async def admin_data(claims: dict = Depends(require_group(ADMIN_GROUP_ID))):
    """Requires membership in the 'admin' security group."""
    return {
        "message": "Authorized: you are a member of the ADMIN group.",
        "admin": claims.get("name"),
        "metrics": {
            "total_users": 1284,
            "active_sessions": 37,
            "error_rate": "0.4%",
            "revenue_mtd": 48230.55,
        },
        "audit_log": [
            {"actor": "alice@contoso.com", "action": "deleted user", "at": "2026-05-29T10:12:00Z"},
            {"actor": "bob@contoso.com", "action": "changed role", "at": "2026-05-30T08:41:00Z"},
        ],
    }
