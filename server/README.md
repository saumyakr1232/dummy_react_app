# Dummy FastAPI server — Azure SSO demo

Serves dummy data over public and Entra-ID-authorized endpoints. Authorized
endpoints perform **full JWKS validation** of the access token (signature +
issuer + audience) and enforce security-group membership via the `groups` claim.

## Endpoints

| Method | Path              | Auth                          |
| ------ | ----------------- | ----------------------------- |
| GET    | `/api/health`     | none                          |
| GET    | `/api/public`     | none                          |
| GET    | `/api/me`         | any signed-in user            |
| GET    | `/api/user/data`  | member of `USER_GROUP_ID`     |
| GET    | `/api/admin/data` | member of `ADMIN_GROUP_ID`    |

## Run

```bash
cd server
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env               # then fill in your Azure values
uvicorn main:app --reload --port 8000
```

Interactive API docs: http://localhost:8000/docs

## Quick checks

```bash
curl localhost:8000/api/public            # 200 dummy JSON
curl localhost:8000/api/me                # 401 (no token)
curl -H "Authorization: Bearer garbage" localhost:8000/api/admin/data   # 401
```

## Environment (`.env`)

See `.env.example`. `API_AUDIENCE` must match the `aud` claim of the access
token your React app requests (the API app registration's client id or its
`api://<id>` Application ID URI).
