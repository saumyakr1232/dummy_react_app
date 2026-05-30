# Deploying this React app to AKS — a learning guide

This walks you from source code on your laptop to a live app on **Azure
Kubernetes Service (AKS)**, explaining *why* at every step — not just the
commands. If you're new to the cloud, read the "Mental model" section first; the
rest will make far more sense.

---

## 1. The mental model: 4 tools, 2 layers

Deploying to Kubernetes feels like a lot of tools at first. It helps to see that
each tool has **one job**, and they split into **two layers**:

| Layer | Tool | One-line job | Cloud-specific? |
|-------|------|--------------|-----------------|
| **Provisioning** (build the ground) | **Terraform** | Create the cluster + registry *in Azure* | Yes (Azure) |
| **Provisioning** | **`az` (Azure CLI)** | Log in to Azure; build images; fetch cluster credentials | Yes (Azure) |
| **Deployment** (run things on the ground) | **kubectl** | Talk to Kubernetes — apply YAML, inspect pods | No — any k8s |
| **Deployment** | **Helm** | Install pre-packaged k8s apps (here: the ingress controller) | No — any k8s |

The key insight: **Terraform builds the empty cluster; kubectl/Helm put your app
on it.** Terraform stops at the edge of the cluster. Everything *inside* the
cluster is kubectl + Helm.

```mermaid
flowchart TB
    subgraph laptop["Your laptop"]
        tf["Terraform<br/>(provision)"]
        az["az CLI<br/>(login, build, creds)"]
        kc["kubectl<br/>(deploy)"]
        helm["Helm<br/>(install ingress)"]
    end

    subgraph azure["Microsoft Azure"]
        rg["Resource Group<br/>(a folder for everything)"]
        acr["ACR<br/>Container Registry<br/>(stores Docker images)"]
        subgraph aks["AKS cluster"]
            nodes["Worker nodes (VMs)<br/>that run your Pods"]
        end
    end

    tf -->|creates| rg
    tf -->|creates| acr
    tf -->|creates| aks
    az -->|builds & pushes image| acr
    az -->|get-credentials| kc
    kc -->|apply YAML| aks
    helm -->|install controller| aks
    aks -->|pulls image| acr
```

> 🧠 **Two kinds of "infrastructure as code".** Terraform describes *Azure
> resources* (a cluster, a registry). Kubernetes YAML describes *what runs on the
> cluster* (Deployments, Services). Both are "declare the end state in a file and
> commit it to git" — but they operate at different altitudes.

---

## 2. How a request reaches your app

Once everything is live, a browser request flows like this:

```mermaid
flowchart LR
    user["🌐 Browser"]
    lb["Azure Load Balancer<br/>(public IP)"]
    ic["NGINX Ingress Controller<br/>(reads Ingress rules,<br/>terminates TLS)"]
    svc["Service<br/>(stable internal IP,<br/>load-balances)"]
    p1["Pod"]
    p2["Pod"]

    user -->|"https://IP/"| lb
    lb --> ic
    ic -->|routes by path| svc
    svc --> p1
    svc --> p2
```

- **Load Balancer** — Azure hands you one public IP. Created automatically when
  the ingress controller asks for it (step 4).
- **Ingress controller** — the actual NGINX process. It reads your *Ingress*
  rules ("`/api` → this Service, `/` → that Service") and enforces them. Also
  where TLS/HTTPS is terminated (see [Going further](#going-further)).
- **Service** — pods are mortal (they restart, move nodes, change IP). A Service
  is a *stable* address in front of whatever pods currently carry a label. It
  load-balances across them.
- **Pods** — your actual running containers. The Deployment keeps N copies alive.

> 🧠 **Why so many hops?** Each layer solves one problem: the LB gives a public
> IP, the ingress does HTTP routing/TLS, the Service hides the ever-changing pod
> IPs, the Deployment keeps pods alive. You could collapse them for a toy, but
> this is the standard, resilient shape.

---

## 3. Prerequisites (install once)

```bash
# Azure CLI — talks to Azure (login, build images, fetch cluster creds)
brew install azure-cli

# Terraform — provisions infra. HashiCorp ships it from their own tap, not
# Homebrew core (`brew install terraform` fails with "No available formula").
brew tap hashicorp/tap
brew install hashicorp/tap/terraform

# kubectl — talks to Kubernetes
brew install kubectl

# Helm — installs the NGINX ingress controller
brew install helm
```

Then authenticate. Every `az` command and Terraform run acts **as this identity**:

```bash
az login                                              # opens a browser
az account set --subscription "<NAME-OR-ID>"          # if you have several
az account show                                       # confirm the right subscription
```

> 💡 You do **not** need Docker installed locally — we build images *inside
> Azure* with `az acr build` (step 3). One less thing to set up, and the build
> runs on Azure's fast network next to the registry.

---

## 4. The workflow at a glance (and why the order matters)

```mermaid
sequenceDiagram
    participant You
    participant TF as Terraform
    participant Azure
    participant ACR
    participant AKS
    participant K as kubectl/Helm

    You->>TF: 1. terraform apply
    TF->>Azure: create RG + ACR + AKS
    Note over Azure: cluster + registry now exist
    You->>Azure: 2. az aks get-credentials
    Azure-->>K: kubeconfig (now kubectl points at AKS)
    You->>ACR: 3. az acr build (image lands in registry)
    You->>K: 4. helm install ingress-nginx
    K->>AKS: controller pods + public IP
    You->>K: 5. kubectl apply -f k8s/
    K->>AKS: Deployment/Service/Ingress
    AKS->>ACR: pull image, start pods
```

**Why this order is not arbitrary:**

1. **Terraform first** — nothing else exists until the cluster + registry do.
2. **get-credentials second** — `kubectl`/`helm` are useless until they know
   *which* cluster to talk to. This step writes that into `~/.kube/config`.
3. **Build the image third** — the cluster needs something to pull. (You *can*
   build before/after; it just has to exist before pods start.)
4. **Ingress controller fourth** — it provisions the public IP and must be
   running before your Ingress *rules* mean anything.
5. **Apply your app last** — now every dependency it references (image, ingress
   controller, cluster) is in place, so pods come up cleanly.

> If you apply the app before the image exists you get `ErrImagePull`; before the
> ingress controller exists, your Ingress object just sits there ignored.

---

## Step 1 — Provision the cluster with Terraform

### What Terraform is, in 30 seconds

Terraform reads `*.tf` files describing **desired Azure resources**, compares
them to a record of what already exists (the **state file**), and makes the
minimum API calls to close the gap. You never write "create then configure then
wait" — you describe the end state and Terraform figures out the order.

```bash
cd terraform
terraform init     # downloads the azurerm + random providers into .terraform/
terraform plan     # DRY RUN: prints exactly what it will create/change. Read it!
terraform apply    # type "yes" to actually create it (~5–10 min)
```

**What each command does:**

| Command | Purpose |
|---------|---------|
| `terraform init` | Download provider plugins (azurerm, random). Run once per repo / after adding providers. |
| `terraform plan` | Show the diff between your `.tf` files and reality. **No changes made.** Always read this. |
| `terraform apply` | Execute the plan. Prompts `yes`. Updates `terraform.tfstate`. |
| `terraform output` | Print values the config exposes (cluster name, registry, etc.). |
| `terraform destroy` | Delete everything in the state. Used at teardown. |
| `terraform fmt` / `validate` | Auto-format / syntax-check your `.tf` files. |

**What just happened:** Terraform read the `.tf` files, worked out the dependency
order (resource group → registry + cluster → the role assignment that lets the
cluster pull from the registry), and called Azure's API for each. It recorded the
result in `terraform.tfstate` — Terraform's *memory* of what exists.

Grab the outputs you'll reuse:

```bash
terraform output                        # all of them
terraform output -raw acr_login_server  # e.g. reactaksacr8kz5s.azurecr.io
terraform output -raw acr_name          # e.g. reactaksacr8kz5s
terraform output -raw aks_cluster_name
terraform output -raw resource_group
```

> 🧠 **Declarative vs imperative & idempotency.** You didn't script *how* to
> build the cluster step by step; you described the end state. Run `terraform
> apply` again and it does **nothing** — reality already matches. That
> idempotency is the whole point of infrastructure-as-code: the file is the
> source of truth, and re-running is always safe.

> ⚠️ **State is precious.** `terraform.tfstate` maps your `.tf` to real Azure
> resource IDs. Lose it and Terraform "forgets" what it made. For a solo learner
> the local file is fine; for a team, see
> [Remote Terraform state](#g5-remote-terraform-state-team-safe).

---

## Step 2 — Connect kubectl to your new cluster

`kubectl` is the Kubernetes remote control. But it needs to know *which* cluster
and *how to authenticate*. That config lives in `~/.kube/config`. This command
fetches AKS's entry and merges it in:

```bash
# Run from the terraform/ dir so the $(...) outputs resolve, or paste the values.
az aks get-credentials \
  --resource-group  $(terraform output -raw resource_group) \
  --name            $(terraform output -raw aks_cluster_name)

kubectl get nodes   # should list your 2 nodes as "Ready"
```

> 🧠 **Contexts.** `~/.kube/config` can hold many clusters; the *current context*
> is the one `kubectl` talks to. `kubectl config get-contexts` lists them,
> `kubectl config use-context <name>` switches. After `get-credentials`, AKS is
> current.

**kubectl commands you'll use constantly:**

| Command | What it shows / does |
|---------|----------------------|
| `kubectl get pods -n <ns>` | List pods in a namespace (`-A` = all namespaces) |
| `kubectl get pods -o wide` | …with node + IP columns |
| `kubectl describe pod <name> -n <ns>` | Events + why a pod is stuck (very useful) |
| `kubectl logs <pod> -n <ns>` | Container stdout/stderr (`-f` to follow) |
| `kubectl apply -f <file/dir>` | Create/update objects from YAML |
| `kubectl get events -n <ns> --sort-by=.lastTimestamp` | Recent cluster events |
| `kubectl rollout status deploy/<name> -n <ns>` | Watch a rolling update |
| `kubectl exec -it <pod> -n <ns> -- sh` | Shell into a container |

---

## Step 3 — Build & push the image to ACR

### ACR vocabulary (worth getting straight once)

| Term | Meaning | Example |
|------|---------|---------|
| **Registry** | The whole private Docker registry | `reactaksacr8kz5s` |
| **Login server** | The registry's hostname — the prefix in image references | `reactaksacr8kz5s.azurecr.io` |
| **Repository** | A named bucket of versions of one image | `react-app` |
| **Tag** | A human label for one build inside a repo | `1.0.0` |
| **Digest** | The immutable `sha256:…` content hash of an exact image | `sha256:5482a4…` |
| **Full reference** | `<login-server>/<repository>:<tag>` | `reactaksacr8kz5s.azurecr.io/react-app:1.0.0` |

`az acr build` uploads your source to Azure, builds the Docker image **there**
(using your `Dockerfile`), and stores it in the registry — no local Docker:

```bash
cd ..   # back to project root (where the Dockerfile is)
ACR_NAME=$(cd terraform && terraform output -raw acr_name)

az acr build \
  --registry "$ACR_NAME" \
  --image react-app:1.0.0 \
  .        # <-- the build context (the dir containing Dockerfile)
```

**Useful ACR commands:**

| Command | Purpose |
|---------|---------|
| `az acr build --registry <r> --image <repo>:<tag> <context>` | Build + push in Azure |
| `az acr repository list --name <r> -o table` | List repositories |
| `az acr repository show-tags --name <r> --repository <repo> -o table` | List tags of an image |
| `az acr login --name <r>` | Auth local Docker to the registry (only if building locally) |
| `az acr repository delete --name <r> --image <repo>:<tag>` | Remove a tag |

> 🧠 **Why tag `1.0.0`, never `latest`.** Immutable, specific tags mean a Pod
> always runs a *known* build, and you can roll back to an exact prior version.
> `latest` is ambiguous — two people pulling "latest" a week apart get different
> code, and `kubectl` can't tell that anything changed. Avoid it in deployments.

> 🧠 **How does AKS pull privately without a password?** Terraform granted the
> cluster's managed identity the `AcrPull` role on the registry
> (`azurerm_role_assignment.aks_acr_pull` in `terraform/main.tf`). So nodes
> authenticate to ACR using their Azure identity — no image-pull secret to manage.

---

## Step 4 — Install the NGINX ingress controller (with Helm)

### What Helm is, in 30 seconds

Helm is the **package manager for Kubernetes** — like `apt`/`brew`, but for
clusters. A **chart** is a templated bundle of k8s YAML; **values** customize it;
an installed instance is a **release**. We use it to install the NGINX ingress
controller (dozens of objects) with one command instead of hand-writing them.

The Ingress YAML you'll write later is just *rules*; something has to **enforce**
them. The ingress controller is that something — NGINX running as pods, watching
for Ingress objects and turning them into real routing + an Azure load balancer.

```mermaid
flowchart LR
    ing["Ingress object<br/>(rules: just data)"] -. watched by .-> ctrl["Ingress Controller<br/>(NGINX pods)"]
    ctrl -->|asks Azure for| lb["Load Balancer<br/>+ public IP"]
    ctrl -->|configures itself to| route["route traffic<br/>per the rules"]
```

```bash
helm upgrade --install ingress-nginx ingress-nginx \
  --repo https://kubernetes.github.io/ingress-nginx \
  --namespace ingress-nginx --create-namespace

# Wait for Azure to hand out a public IP (a minute or two)
kubectl get service ingress-nginx-controller -n ingress-nginx --watch
```

When `EXTERNAL-IP` flips from `<pending>` to a real IP, press Ctrl+C. **That IP is
your app's front door** for everything.

> 🧠 **`upgrade --install` is idempotent.** It installs the release if missing,
> upgrades it if present. Safe to re-run — same philosophy as `terraform apply`.

**Useful Helm commands:**

| Command | Purpose |
|---------|---------|
| `helm list -A` | List releases across all namespaces |
| `helm upgrade --install <name> <chart> --repo <url> -n <ns>` | Install or upgrade |
| `helm upgrade <name> ... --reuse-values --set key=val` | Tweak one value, keep the rest |
| `helm get values <name> -n <ns>` | Show the values a release was installed with |
| `helm uninstall <name> -n <ns>` | Remove a release (releases the LB/IP) |

---

## Step 5 — Deploy the app

The Deployment references your image by **full registry path**
(`<login-server>/react-app:1.0.0`). Put your real login server into the manifest:

```bash
ACR_LOGIN_SERVER=$(cd terraform && terraform output -raw acr_login_server)
echo "$ACR_LOGIN_SERVER"   # ⚠️ MUST NOT be empty — verify before using it

# If the manifest still has the __ACR_LOGIN_SERVER__ placeholder:
# macOS sed; on Linux drop the empty '' after -i
sed -i '' "s|__ACR_LOGIN_SERVER__|$ACR_LOGIN_SERVER|" k8s/deployment.yaml

# Apply all manifests. k8s reconciles until consistent, so order within the dir
# doesn't matter.
kubectl apply -f k8s/
kubectl get pods -n react-app --watch   # wait for 2/2 pods "Running" & "Ready"
```

> ⚠️ **The empty-variable trap (real bug we hit).** If `$ACR_LOGIN_SERVER` is
> empty (e.g. the `$(cd terraform && terraform output ...)` subshell failed),
> `kubectl set image` produces an image like `/react-app:1.1.0` with **no
> registry**, and the new pod fails with `InvalidImageName` — the rollout then
> hangs forever at "1 out of 2 new replicas have been updated" because k8s won't
> retire the healthy old pods. **Always `echo` the variable first**, or just use
> the literal `reactaksacr8kz5s.azurecr.io`.

> 🧠 **Labels & selectors — the glue.** The Deployment, Service, and Pods all
> share `app: react-app`. The Service finds pods *by label*; the Deployment
> manages pods *by label*. No hardcoded IPs anywhere — everything matches
> dynamically, which is exactly why pods can come and go freely.

---

## Step 6 — Visit your app

```bash
kubectl get ingress -n react-app   # ADDRESS column = the public IP
```

Open `http://<that-ip>/`. You should see the React app. Navigate to a route and
refresh — the SPA fallback in `nginx.conf` (`try_files … /index.html`) keeps it
from 404ing.

> ⚠️ **If your app uses MSAL / Entra ID login, plain HTTP will break it.** MSAL
> needs the **Web Crypto API**, which browsers only expose in a *secure context*
> (HTTPS or `localhost`). Over `http://<ip>` it throws `crypto_nonexistent` and
> the page renders blank. You must add TLS — see
> [TLS/HTTPS](#g1-tlshttps-the-real-fix-msal-needs-it) below.

---

## Updating the app later (rolling updates)

```bash
az acr build --registry "$ACR_NAME" --image react-app:1.1.0 .   # new immutable tag
kubectl set image deployment/react-app react-app=$ACR_LOGIN_SERVER/react-app:1.1.0 -n react-app
kubectl rollout status deployment/react-app -n react-app        # watch it
# Roll back if it went wrong:
kubectl rollout undo deployment/react-app -n react-app
```

```mermaid
flowchart LR
    subgraph before["Before"]
        o1["Pod v1"]
        o2["Pod v1"]
    end
    subgraph during["During (zero downtime)"]
        d1["Pod v1"]
        d2["Pod v2 ✅ ready"]
    end
    subgraph after["After"]
        n1["Pod v2"]
        n2["Pod v2"]
    end
    before -->|"set image"| during -->|old pods retired| after
```

Kubernetes brings up a new pod, **waits for its readiness probe**, then retires
an old one — repeating until all pods are new. If new pods never become ready
(bad image, failing probe), it stops and keeps the old ones serving. That's why a
broken deploy *hangs* rather than taking your site down.

---

## Tear it all down (stop paying!)

```bash
kubectl delete -f k8s/                         # remove the app objects
helm uninstall ingress-nginx -n ingress-nginx  # release the public IP / load balancer
cd terraform && terraform destroy              # delete cluster + registry + group
```

Because every Azure resource lives in one resource group, `terraform destroy` is
clean and complete — no orphaned resources quietly billing you.

---

# Going further

These turn the demo into something closer to production. Each is self-contained.

## G1. TLS/HTTPS (the real fix — MSAL needs it)

You have two routes. Pick based on whether you have a hostname.

### Option A — Self-signed cert (fastest; demo only)

Works in ~2 minutes and makes the context secure (so MSAL works). The browser
shows a one-time "Not secure → proceed" warning. No domain needed.

```bash
# 1. Generate a self-signed cert (SAN must list how you'll reach it)
openssl req -x509 -nodes -newkey rsa:2048 \
  -keyout tls.key -out tls.crt -days 365 \
  -subj "/CN=<your-ip-or-host>/O=demo" \
  -addext "subjectAltName=IP:<your-ip>"      # or DNS:<your-host>

# 2. Store it as a TLS Secret in the app namespace
kubectl create secret tls react-app-tls \
  --cert=tls.crt --key=tls.key -n react-app

# 3. Reference it from the Ingress + force HTTPS (see annotations below)
```

In `k8s/ingress.yaml`:
```yaml
metadata:
  annotations:
    # For a host-less catch-all rule, plain ssl-redirect is skipped — use force.
    nginx.ingress.kubernetes.io/force-ssl-redirect: "true"
spec:
  tls:
    - secretName: react-app-tls
```

> ⚠️ A `tls:` block with **no `hosts:`** does *not* automatically become the
> controller's default cert — NGINX will serve its built-in "Fake Certificate"
> instead (still HTTPS, so MSAL works, but it's not *your* cert). To serve your
> cert by default you'd set the controller-wide flag
> `--default-ssl-certificate=react-app/react-app-tls` via `helm upgrade`. That
> reconfigures shared infra, so weigh it for a learning cluster.

### Option B — Trusted cert via cert-manager + Let's Encrypt (proper)

`cert-manager` is an operator that **automatically obtains and renews** free
Let's Encrypt certificates. The catch: **Let's Encrypt won't issue for a raw IP**
— you need a hostname (see [G2](#g2-a-real-domain) or use the free `nip.io` trick,
e.g. `<ip>.nip.io`).

```mermaid
sequenceDiagram
    participant CM as cert-manager
    participant LE as Let's Encrypt
    participant ING as Ingress (NGINX)
    Note over CM: you create an Ingress with a tls host + annotation
    CM->>LE: request cert for app.example.com
    LE-->>CM: "prove you own it" (HTTP-01 challenge)
    CM->>ING: serve /.well-known/acme-challenge/...
    LE->>ING: fetch the challenge file
    LE-->>CM: ✅ issue signed certificate
    CM->>ING: store cert in a TLS Secret (auto-renews ~60d)
```

```bash
# Install cert-manager (CRDs + controller)
helm upgrade --install cert-manager cert-manager \
  --repo https://charts.jetstack.io \
  --namespace cert-manager --create-namespace \
  --set crds.enabled=true
```

Create a `ClusterIssuer` (one-time), then annotate the Ingress:
```yaml
# clusterissuer.yaml
apiVersion: cert-manager.io/v1
kind: ClusterIssuer
metadata:
  name: letsencrypt-prod
spec:
  acme:
    server: https://acme-v02.api.letsencrypt.org/directory
    email: you@example.com
    privateKeySecretRef:
      name: letsencrypt-prod
    solvers:
      - http01:
          ingress:
            class: nginx
```
```yaml
# in k8s/ingress.yaml
metadata:
  annotations:
    cert-manager.io/cluster-issuer: "letsencrypt-prod"
    nginx.ingress.kubernetes.io/ssl-redirect: "true"
spec:
  tls:
    - hosts: ["app.example.com"]
      secretName: react-app-tls   # cert-manager fills this in automatically
  rules:
    - host: app.example.com
      http: { paths: [ ... ] }
```

cert-manager sees the annotation, runs the ACME challenge, and writes the signed
cert into the Secret. Renewal is automatic.

## G2. A real domain

1. Buy a domain (or use a subdomain you control).
2. Create an **A record** pointing the hostname at the ingress public IP:
   ```
   app.example.com.   A   134.33.252.37
   ```
3. Add `host:` to the Ingress rules so NGINX routes by hostname:
   ```yaml
   rules:
     - host: app.example.com
       http: { paths: [ ... ] }
   ```
4. Now Let's Encrypt ([G1 option B](#option-b--trusted-cert-via-cert-manager--lets-encrypt-proper))
   can issue a trusted cert for that name. No more browser warnings.

```mermaid
flowchart LR
    dns["DNS A record<br/>app.example.com → 134.33.252.37"]
    user["Browser → app.example.com"] --> dns --> lb["Ingress public IP"] --> ic["NGINX matches host:"] --> svc["Service → Pods"]
```

## G3. Autoscaling (HorizontalPodAutoscaler)

An **HPA** watches a metric (e.g. CPU) and adds/removes pod replicas to keep it
near a target. Requires the **metrics-server** (built into AKS) and resource
`requests` on your containers (your manifests already set these).

```mermaid
flowchart LR
    metrics["metrics-server<br/>(reads pod CPU)"] --> hpa["HPA<br/>target: 60% CPU"]
    hpa -->|"load high → scale up"| dep["Deployment<br/>2 → 10 replicas"]
    hpa -->|"load low → scale down"| dep
```

```yaml
# k8s/hpa.yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: react-app
  namespace: react-app
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: react-app
  minReplicas: 2
  maxReplicas: 10
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 60   # add pods when avg CPU > 60%
```
```bash
kubectl apply -f k8s/hpa.yaml
kubectl get hpa -n react-app   # shows current vs target and replica count
```

## G4. CI/CD with GitHub Actions

Move steps 3 & 5 into a pipeline so **`git push` deploys**. The runner logs into
Azure (via an OIDC federated credential — no stored passwords), builds the image,
and rolls the deployment.

```mermaid
flowchart LR
    push["git push to main"] --> gha["GitHub Actions runner"]
    gha -->|az login (OIDC)| azure["Azure"]
    gha -->|az acr build| acr["ACR (new tag)"]
    gha -->|kubectl set image| aks["AKS rolling update"]
```

```yaml
# .github/workflows/deploy.yml
name: deploy
on:
  push: { branches: [main] }
permissions:
  id-token: write       # for OIDC login to Azure
  contents: read
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: azure/login@v2
        with:
          client-id: ${{ secrets.AZURE_CLIENT_ID }}
          tenant-id: ${{ secrets.AZURE_TENANT_ID }}
          subscription-id: ${{ secrets.AZURE_SUBSCRIPTION_ID }}
      - name: Build image
        run: az acr build --registry $ACR_NAME --image react-app:${{ github.sha }} .
      - name: Deploy
        run: |
          az aks get-credentials -g $RG -n $CLUSTER
          kubectl set image deployment/react-app \
            react-app=$ACR_LOGIN_SERVER/react-app:${{ github.sha }} -n react-app
          kubectl rollout status deployment/react-app -n react-app
```

> 🧠 Tagging the image with `${{ github.sha }}` gives every commit a unique,
> traceable image — you always know exactly which commit a pod is running.

## G5. Remote Terraform state (team-safe)

Right now `terraform.tfstate` is a local file. If a teammate also runs `apply`
with their own copy, you get drift and possible corruption. The fix: store state
in an **Azure Storage account** with **state locking**, so only one `apply` runs
at a time and everyone shares one source of truth.

```mermaid
flowchart TB
    you["You: terraform apply"] --> blob
    mate["Teammate: terraform apply"] -. blocked while locked .-> blob
    blob["Azure Storage<br/>(remote state + lock)"]
```

```bash
# One-time: create the storage to hold state
az group create -n tfstate-rg -l eastus
az storage account create -n tfstateXXXX -g tfstate-rg --sku Standard_LRS
az storage container create -n tfstate --account-name tfstateXXXX
```
```hcl
# terraform/providers.tf — add a backend block
terraform {
  backend "azurerm" {
    resource_group_name  = "tfstate-rg"
    storage_account_name = "tfstateXXXX"
    container_name       = "tfstate"
    key                  = "react-aks.tfstate"
  }
}
```
```bash
terraform init -migrate-state   # moves your local state into the blob
```

---

## Appendix — command cheat-sheet

```bash
# Azure
az login                                   # authenticate
az account show                            # current subscription
az acr build --registry R --image a:tag .  # build + push image
az aks get-credentials -g RG -n CLUSTER    # wire kubectl to a cluster

# Terraform (run in terraform/)
terraform init | plan | apply | destroy
terraform output -raw <name>

# kubectl
kubectl get pods|svc|ingress|deploy -n NS
kubectl describe pod NAME -n NS            # why is it stuck?
kubectl logs -f POD -n NS                  # follow logs
kubectl apply -f k8s/                      # declare desired state
kubectl set image deploy/D C=IMAGE -n NS   # roll a new image
kubectl rollout status|undo deploy/D -n NS # watch / roll back

# Helm
helm list -A
helm upgrade --install NAME CHART --repo URL -n NS
helm uninstall NAME -n NS
```
