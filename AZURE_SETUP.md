# Azure setup — Entra ID SSO + App Insights

This walks through everything you need in the Azure portal to make the auth demo
fully functional. The `/public` page and the backend's `/api/public` work without
any of this; login and the authorized endpoints require it.

## Concepts (what you'll see in the app)

- **ID token** — proves *who you are* to the SPA. Contains `name`, `oid`, `tid`,
  `groups`, etc. Audience = the SPA's client id.
- **Access token** — your *pass to the API*. Sent as `Authorization: Bearer ...`.
  Audience = the API app registration. The FastAPI server validates its signature
  against Entra's public keys (JWKS) and reads the `groups` claim for authorization.
- **Refresh token** — used by MSAL to silently get new access tokens. In a browser
  SPA it lives inside MSAL's cache and is never exposed to your code.
- **Authorization** — roles come from Entra **security-group** membership, surfaced
  in the `groups` claim and mapped to friendly role names via env vars.

---

## 1. Register the SPA app

1. Entra ID → **App registrations** → **New registration**.
2. Name it (e.g. `sso-demo-spa`), Supported account types: single tenant.
3. **Authentication** → **Add a platform** → **Single-page application** →
   redirect URI `http://localhost:5173`.
4. Copy the **Application (client) ID** → `VITE_AZURE_CLIENT_ID`.
5. Copy the **Directory (tenant) ID** → `VITE_AZURE_TENANT_ID`.

## 2. Register the API app + expose a scope

1. **New registration**, name it (e.g. `sso-demo-api`).
2. **Expose an API** → set Application ID URI to `api://<api-client-id>` (default).
3. **Add a scope** named `access_as_user` (admins + users can consent).
4. The full scope string is `api://<api-client-id>/access_as_user`
   → `VITE_API_SCOPE` (frontend).
5. The API app's client id (or the `api://...` URI) → `API_AUDIENCE` (server).

## 3. Grant the SPA permission to call the API

1. In the **SPA app** → **API permissions** → **Add a permission** → **My APIs** →
   select the API app → check `access_as_user` → **Add**.
2. Click **Grant admin consent** (recommended for the demo).

## 4. Create the two security groups

1. Entra ID → **Groups** → **New group** (Security type). Create two:
   `demo-admins` and `demo-users`.
2. Add your test user(s) as members.
3. Copy each group's **Object Id**:
   - admins → `VITE_ADMIN_GROUP_ID` (frontend) + `ADMIN_GROUP_ID` (server)
   - users → `VITE_USER_GROUP_ID` (frontend) + `USER_GROUP_ID` (server)

## 5. Emit the groups claim

On **both** app registrations → **Token configuration** → **Add groups claim** →
choose **Security groups** → check the **ID** and **Access** token boxes. This makes
Entra include `groups` (group Object IDs) in the tokens.

> Note on "groups overage": if a user belongs to too many groups, Entra omits the
> `groups` claim and sends `_claim_names` instead. The app detects this and shows a
> message; production apps query Microsoft Graph in that case.

## 6. Application Insights (optional, for monitoring/analytics)

1. Azure portal → **Application Insights** → **Create** a resource.
2. Copy its **Connection String** → `VITE_APPINSIGHTS_CONNECTION_STRING`.
3. Telemetry lands under **Application Insights → Investigate → Performance /
   Failures / Users**, and you can query `pageViews`, `dependencies`, `customEvents`
   in **Logs (KQL)**. Custom events: `role_page_view`; 403s are logged as exceptions.
   Leave the connection string blank to disable telemetry entirely.

---

## 7. Fill in the env files

Frontend — copy `.env.example` to `.env` and fill the `VITE_*` values above.
Backend — `cd server && cp .env.example .env` and fill `AZURE_TENANT_ID`,
`API_AUDIENCE`, `ADMIN_GROUP_ID`, `USER_GROUP_ID`.

## 8. Run

```bash
# backend
cd server && source .venv/bin/activate && uvicorn main:app --reload --port 8000
# frontend (separate terminal)
npm run dev
```

Open http://localhost:5173 → **Se connecter** → after login, try `/private`,
`/token-inspector`, `/admin`, `/user`.
