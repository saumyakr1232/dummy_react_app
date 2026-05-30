# Deploying the FastAPI server to AKS — a learning guide

Companion to [DEPLOY.md](DEPLOY.md), which deployed the React frontend and
explains the tools in depth (Terraform, Helm, kubectl, `az acr`, ACR
vocabulary). **Read that first.** This guide adds the **`server/` FastAPI app** to
the **same** cluster, registry, namespace, and ingress — and focuses on what's
*different* about shipping a backend: secrets, health probes, and same-origin
routing.

---

## 1. How the two apps fit together

Both apps live behind **one public IP**. The ingress is an HTTP router that sends
traffic to one of two Services based on the URL path:

```mermaid
flowchart LR
    user["🌐 Browser"]
    ic["NGINX Ingress<br/>(one public IP, TLS)"]
    api["Service: azure-sso-api :8000"]
    web["Service: react-app :80"]
    apipods["FastAPI pods<br/>(uvicorn)"]
    webpods["nginx/SPA pods"]

    user --> ic
    ic -->|"path /api/*"| api --> apipods
    ic -->|"path /*"| web --> webpods
```

Because the SPA and API share an origin (`https://<ip>/` and `https://<ip>/api`),
the browser makes **same-origin** calls to `/api/...`:

- **No CORS preflight** in production — the browser never treats it as
  cross-origin, so you avoid a whole class of headaches.
- **No second hostname/cert** to manage — one ingress, one IP, one cert.

> 🧠 **Why path-based routing, not two domains?** Two domains (`app.com` +
> `api.app.com`) is also valid and common. Path-based is simpler for a demo: one
> IP, one cert, same-origin. The trade-off is you can't scale/deploy the two
> behind *different* load balancers — fine here.

### Files this guide adds

| File | Role |
|------|------|
| `server/Dockerfile` | Builds the Python image (`uvicorn main:app` on :8000) |
| `server/.dockerignore` | Keeps `.env` / `.venv` out of the image |
| `k8s/api-deployment.yaml` | 2 API pods, env from a Secret, probes `/api/health` |
| `k8s/api-service.yaml` | ClusterIP on :8000 (internal address for the pods) |
| `k8s/ingress.yaml` | Adds a `/api` rule (frontend keeps `/`) |
| `.env.production` | Sets the SPA's API base URL to "" (same-origin) at build |

---

## 2. Frontend vs backend image — the key difference

The frontend and backend Dockerfiles look different *on purpose*:

| | Frontend (`Dockerfile`) | Backend (`server/Dockerfile`) |
|---|---|---|
| Build output | Static HTML/JS/CSS compiled by Vite | None — Python runs as-is |
| Final image | nginx serving files | python + uvicorn running the app |
| Stages | **Multi-stage** (node to build → nginx to serve) | **Single-stage** |
| Listens on | :80 | :8000 |
| Config baked at | **build time** (`VITE_*` inlined into JS) | **runtime** (env vars from a Secret) |

> 🧠 **This last row matters a lot.** The frontend's config is *frozen into the
> JS at build time* — change `VITE_API_BASE_URL` and you must **rebuild the
> image**. The backend reads env vars *at runtime*, so you change a Secret and
> just **restart the pods** — no rebuild. Same idea, opposite mechanism.

---

## Step 1 — Build & push the API image

`az acr build` builds in Azure (no local Docker — see
[DEPLOY.md §3](DEPLOY.md#step-3--build--push-the-image-to-acr) for the ACR
vocabulary). Note the `server/` build context at the end — that's where the API's
Dockerfile lives.

```bash
cd /Users/saumya/Projects/dummy_react_app
ACR_NAME=$(cd terraform && terraform output -raw acr_name)
echo "$ACR_NAME"   # ⚠️ verify non-empty before using

az acr build --registry "$ACR_NAME" --image azure-sso-api:1.0.0 server/
```

> Confirm the image prefix in `k8s/api-deployment.yaml` matches
> `terraform output -raw acr_login_server`. It's currently
> `reactaksacr8kz5s.azurecr.io`. (Same registry as the frontend — one registry
> can hold many repositories: `react-app` *and* `azure-sso-api`.)

## Step 2 — Connect kubectl (skip if already connected)

Only needed if `kubectl` isn't already pointed at the cluster from the frontend
deploy. See [DEPLOY.md §2](DEPLOY.md#step-2--connect-kubectl-to-your-new-cluster)
for what this does (writes AKS into `~/.kube/config`).

```bash
cd terraform
az aks get-credentials \
  --resource-group $(terraform output -raw resource_group) \
  --name           $(terraform output -raw aks_cluster_name)
cd ..
kubectl get nodes
```

## Step 3 — Create the API's config Secret

The backend needs its Entra ID config (tenant, audience, group IDs). These are
**sensitive and environment-specific**, so they don't belong in the image or in
git. Kubernetes **Secrets** are the answer: the Deployment's `envFrom` injects
every key in the Secret as an environment variable into the container.

```mermaid
flowchart LR
    secret["Secret: azure-sso-api-env<br/>AZURE_TENANT_ID, API_AUDIENCE,<br/>ADMIN_GROUP_ID, USER_GROUP_ID, ALLOWED_ORIGINS"]
    secret -->|"envFrom (injects all keys)"| pod["FastAPI container<br/>reads os.environ"]
```

We create it **imperatively** (not as a committed YAML) so the real GUIDs never
land in git. Keys mirror [server/.env.example](server/.env.example):

```bash
kubectl create secret generic azure-sso-api-env \
  --namespace react-app \
  --from-literal=AZURE_TENANT_ID='<tenant-guid>' \
  --from-literal=API_AUDIENCE='api://<api-client-id>' \
  --from-literal=ADMIN_GROUP_ID='<admin-group-guid>' \
  --from-literal=USER_GROUP_ID='<user-group-guid>' \
  --from-literal=ALLOWED_ORIGINS='https://<ingress-ip-or-domain>'
```

> The `react-app` namespace must already exist (it does if the frontend is
> deployed; otherwise `kubectl apply -f k8s/namespace.yaml` first).
>
> Same-origin means CORS is effectively unused in prod, but set `ALLOWED_ORIGINS`
> to your ingress URL anyway (use `https://` once TLS is on). For a quick demo
> `*` works.
>
> 🔁 **To change a value later** (env vars are read at startup, so pods must
> restart to see it):
> ```bash
> kubectl create secret generic azure-sso-api-env -n react-app \
>   --from-literal=KEY='newval' ... --dry-run=client -o yaml | kubectl apply -f -
> kubectl rollout restart deployment/azure-sso-api -n react-app
> ```

> 🧠 **Secret ≠ encrypted.** k8s Secrets are only base64-encoded at rest by
> default. They keep values out of your image and git and let you control access
> via RBAC — but for real secrets management, layer on Azure Key Vault + the
> CSI driver. Good enough to know for now.

## Step 4 — Apply the manifests

`kubectl apply -f k8s/` applies **everything** in `k8s/` (frontend + API + the
updated ingress). Re-applying the unchanged frontend objects is a harmless no-op
— that's the point of declarative apply: it reconciles to the desired state.

```bash
kubectl apply -f k8s/
kubectl get pods -n react-app --watch   # wait for azure-sso-api pods 2/2 Running
```

> 🧠 **Health probes** (in `api-deployment.yaml`). Kubernetes calls
> `GET /api/health` on each pod:
> - **readinessProbe** — "is this pod ready for traffic?" Until it passes, the
>   Service won't route to the pod (so a slow-starting pod doesn't get requests).
> - **livenessProbe** — "is this pod still alive?" If it starts failing, k8s
>   restarts the container.
> Your `/api/health` endpoint (no auth) exists precisely so these probes work.

## Step 5 — Point the frontend at the same origin (rebuild)

The SPA bakes `VITE_API_BASE_URL` in **at build time**. The committed `.env`
points it at `http://localhost:8000` (dev only). [.env.production](.env.production)
overrides it to `""` so the deployed SPA calls **relative** `/api/...` on the
ingress origin — which the ingress routes to the API.

```bash
ACR_NAME=$(cd terraform && terraform output -raw acr_name)
ACR_LOGIN_SERVER=$(cd terraform && terraform output -raw acr_login_server)
echo "$ACR_LOGIN_SERVER"   # ⚠️ MUST NOT be empty (see the empty-variable trap in DEPLOY.md)

az acr build --registry "$ACR_NAME" --image react-app:1.2.0 .
kubectl set image deployment/react-app react-app=$ACR_LOGIN_SERVER/react-app:1.2.0 -n react-app
kubectl rollout status deployment/react-app -n react-app
```

> 🔐 **If the SPA uses MSAL login**, two more things are required (we hit both):
> 1. **HTTPS is mandatory** — MSAL needs a secure context or it throws
>    `crypto_nonexistent` and renders blank. Add TLS per
>    [DEPLOY.md → TLS/HTTPS](DEPLOY.md#g1-tlshttps-the-real-fix-msal-needs-it).
> 2. **Redirect URI** — set `VITE_AZURE_REDIRECT_URI=https://<host>` in
>    `.env.production` (https!), rebuild, **and** register that exact URL as a
>    *Single-page application* redirect URI on the app registration in the Azure
>    portal. Otherwise login fails with `AADSTS50011: redirect URI does not
>    match`. (Entra often rejects raw public IPs — use a hostname like
>    `<ip>.nip.io` if so.)

## Step 6 — Verify

```bash
IP=$(kubectl get ingress react-app -n react-app -o jsonpath='{.status.loadBalancer.ingress[0].ip}')

# Use -k if you're on a self-signed cert
curl -k https://$IP/api/health    # → {"status":"ok"}        (no auth)
curl -k https://$IP/api/public    # → dummy public data       (no auth)
curl -ik https://$IP/api/me        # → 401 + WWW-Authenticate  (auth is wired)
```

Then open `https://$IP/` and exercise the Public / Private / User / Admin pages.

---

## How auth flows end-to-end (mental model)

```mermaid
sequenceDiagram
    participant B as Browser (SPA + MSAL)
    participant E as Entra ID
    participant API as FastAPI (server/auth.py)
    B->>E: login (redirect URI must be registered)
    E-->>B: ID token (who you are) + Access token (aud = your API)
    B->>API: GET /api/user/data  (Authorization: Bearer ACCESS_TOKEN)
    API->>E: fetch JWKS (public keys), once & cached
    API->>API: verify signature, aud == API_AUDIENCE, issuer, expiry, groups
    alt valid + in USER_GROUP_ID
        API-->>B: 200 + data
    else bad/expired/wrong group
        API-->>B: 401 / 403
    end
```

- The **access token** (not the ID token) is what the SPA sends to the API. Its
  `aud` must equal the server's `API_AUDIENCE`.
- The server validates it offline using Entra's **JWKS** public keys — no call to
  Entra per request.
- `groups` claims drive USER/ADMIN authorization via `require_group(...)`.

---

## Updating the API later

Because the backend reads config at runtime, day-to-day you only rebuild for
**code** changes:

```bash
az acr build --registry "$ACR_NAME" --image azure-sso-api:1.1.0 server/
kubectl set image deployment/azure-sso-api azure-sso-api=$ACR_LOGIN_SERVER/azure-sso-api:1.1.0 -n react-app
kubectl rollout status deployment/azure-sso-api -n react-app
# Roll back if needed:
kubectl rollout undo deployment/azure-sso-api -n react-app
```

For **config** changes, update the Secret and `rollout restart` (no rebuild) —
see Step 3.

---

## Troubleshooting

| Symptom | Likely cause / fix |
|---------|--------------------|
| Pod `CrashLoopBackOff` | `kubectl logs deploy/azure-sso-api -n react-app`. Usually a missing/typo'd Secret key (the app needs `AZURE_TENANT_ID` + `API_AUDIENCE`). |
| `/api/*` returns the React app, not JSON | The ingress `/api` rule didn't apply. `kubectl describe ingress react-app -n react-app` and confirm both paths are listed (more specific `/api` before `/`). |
| `ImagePullBackOff` / `InvalidImageName` | Image tag/registry in `api-deployment.yaml` is wrong, the tag wasn't pushed, or `$ACR_LOGIN_SERVER` was empty when you ran `set image`. Verify with `echo`. |
| Browser 401 on protected pages | Token `aud` must equal `API_AUDIENCE`; the SPA's `VITE_API_SCOPE` and the server's `API_AUDIENCE` must reference the **same** API app registration. Paste the token into [jwt.ms](https://jwt.ms) to check `aud`. |
| Rollout hangs at "1 of 2 updated" | New pod never became ready (bad image or failing probe). `kubectl get pods` + `describe` the new pod. k8s correctly keeps old pods serving until the new one is healthy. |
| Login: `AADSTS50011 redirect URI mismatch` | The `https://<host>` the SPA sends isn't registered (or you registered `http`). Fix `.env.production` to `https`, rebuild, register the exact URL in Entra. |

---

## See also

- [DEPLOY.md](DEPLOY.md) — the tool primers (Terraform/Helm/kubectl/ACR), the
  request-path diagram, rolling updates, and the **Going further** sections:
  TLS via cert-manager, real domains, autoscaling (HPA), CI/CD, and remote
  Terraform state.
