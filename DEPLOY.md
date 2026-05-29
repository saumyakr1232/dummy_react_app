# Deploying this React app to AKS — a learning guide

This walks you from source code to a live app on **Azure Kubernetes Service (AKS)**,
explaining *why* at each step. Two layers of "infrastructure as code" are involved:

| Layer | Tool | What it does | Cloud-specific? |
|-------|------|--------------|-----------------|
| **Provisioning** | Terraform (`terraform/`) | Creates the AKS cluster + container registry | Yes (Azure) |
| **Deployment** | Kubernetes YAML (`k8s/`) | Declares what runs *on* the cluster | No — runs on any k8s |

The request path once everything is live:

```
Internet → NGINX Ingress (public IP) → Service → Pods (nginx serving your build)
```

---

## Prerequisites (install once)

```bash
# Azure CLI — talks to Azure
brew install azure-cli

# Terraform — provisions infra.
# HashiCorp ships it from their own tap, not Homebrew core (`brew install
# terraform` will fail with "No available formula").
brew tap hashicorp/tap
brew install hashicorp/tap/terraform

# kubectl — talks to Kubernetes
brew install kubectl

# Helm — installs the NGINX ingress controller
brew install helm
```

Then log in. This is what Terraform and the az commands authenticate as:

```bash
az login
az account set --subscription "<YOUR-SUBSCRIPTION-NAME-OR-ID>"   # if you have several
az account show   # confirm you're pointed at the right subscription
```

> 💡 You do **not** need Docker installed locally — we build the image *inside
> Azure* with `az acr build` (step 5). One less thing to set up.

---

## Step 1 — Provision the cluster with Terraform

```bash
cd terraform
terraform init     # downloads the azurerm + random providers
terraform plan     # DRY RUN: shows exactly what it will create. Read this!
terraform apply    # type "yes" to actually create it (~5–10 min)
```

**What just happened:** Terraform read `*.tf`, figured out the dependency order
(resource group → registry + cluster → role assignment), and called Azure's API
to create each one. It recorded everything in a `terraform.tfstate` file — that
file is Terraform's memory of what exists, so next time it only changes the diff.

Grab the outputs you'll need:

```bash
terraform output                       # see them all
terraform output -raw acr_login_server # e.g. reactaksacrx9k2.azurecr.io
```

> 🧠 **Concept — declarative vs imperative.** You didn't tell Terraform *how* to
> build the cluster step by step; you described the desired end state and it
> reconciled reality to match. Run `terraform apply` again and it does nothing —
> reality already matches. That idempotency is the whole point of IaC.

---

## Step 2 — Connect kubectl to your new cluster

```bash
# Use the Terraform outputs (run from terraform/ dir, or paste the values)
az aks get-credentials \
  --resource-group  $(terraform output -raw resource_group) \
  --name            $(terraform output -raw aks_cluster_name)

kubectl get nodes   # should list your 2 nodes as "Ready"
```

This merges cluster credentials into `~/.kube/config`. `kubectl` now points at AKS.

---

## Step 3 — Build & push the image to ACR

`az acr build` uploads your source to Azure, builds the Docker image there using
the `Dockerfile`, and stores it in your registry — no local Docker needed.

```bash
cd ..   # back to project root (where the Dockerfile is)

ACR_NAME=$(cd terraform && terraform output -raw acr_name)

az acr build \
  --registry "$ACR_NAME" \
  --image react-app:1.0.0 \
  .
```

> 🧠 **Concept — image tags.** We tag `1.0.0`, not `latest`. Immutable, specific
> tags mean a Pod always runs a known build and you can roll back precisely.
> `latest` is ambiguous — avoid it in deployments.

---

## Step 4 — Install the NGINX ingress controller

The Ingress YAML is just rules; something has to *enforce* them. The NGINX
ingress controller runs as pods in the cluster and provisions an Azure load
balancer with a public IP.

```bash
helm upgrade --install ingress-nginx ingress-nginx \
  --repo https://kubernetes.github.io/ingress-nginx \
  --namespace ingress-nginx --create-namespace

# Wait for Azure to hand out a public IP (may take a minute or two)
kubectl get service ingress-nginx-controller -n ingress-nginx --watch
```

When `EXTERNAL-IP` changes from `<pending>` to an actual IP, press Ctrl+C. That
IP is your app's front door.

---

## Step 5 — Deploy the app

The Deployment references your image by full registry path. Substitute your real
registry hostname into the manifest (it currently has a `__ACR_LOGIN_SERVER__`
placeholder):

```bash
ACR_LOGIN_SERVER=$(cd terraform && terraform output -raw acr_login_server)

# macOS sed; on Linux drop the empty '' after -i
sed -i '' "s|__ACR_LOGIN_SERVER__|$ACR_LOGIN_SERVER|" k8s/deployment.yaml

# Apply all manifests. Order doesn't matter — k8s reconciles until it's consistent.
kubectl apply -f k8s/

kubectl get pods -n react-app --watch   # wait for 2/2 pods "Running" & "Ready"
```

> 🧠 **Concept — labels & selectors.** Notice the Deployment, Service, and Pods
> all share `app: react-app`. That label is the glue: the Service finds pods by
> label, the Deployment manages pods by label. There are no hardcoded IPs
> anywhere — everything is matched dynamically.

---

## Step 6 — Visit your app

```bash
kubectl get ingress -n react-app   # ADDRESS column = the ingress public IP
```

Open `http://<that-ip>/` in a browser. You should see the React app. Try
navigating to a route and refreshing — the SPA fallback in `nginx.conf` keeps it
from 404ing.

---

## Updating the app later

```bash
az acr build --registry "$ACR_NAME" --image react-app:1.1.0 .   # new tag
kubectl set image deployment/react-app react-app=$ACR_LOGIN_SERVER/react-app:1.1.0 -n react-app
kubectl rollout status deployment/react-app -n react-app        # watch the rolling update
# Roll back if it went wrong:
kubectl rollout undo deployment/react-app -n react-app
```

Kubernetes does a **rolling update**: it brings up new pods, waits for their
readiness probe, then retires old ones — zero downtime.

---

## Tear it all down (stop paying!)

```bash
kubectl delete -f k8s/                       # remove the app
helm uninstall ingress-nginx -n ingress-nginx # release the public IP / load balancer
cd terraform && terraform destroy            # delete cluster + registry + group
```

`terraform destroy` removes everything Terraform created. Because all the Azure
resources live in one resource group, this is clean and complete.

---

## Where to go next (learning ideas)

- **TLS/HTTPS**: install `cert-manager`, get a free Let's Encrypt cert, set
  `ssl-redirect: "true"` in the Ingress and add a `tls:` block.
- **A real domain**: point an A record at the ingress IP and set `host:` in the
  Ingress.
- **Autoscaling**: add a `HorizontalPodAutoscaler` to scale pods on CPU.
- **CI/CD**: move steps 3 & 5 into GitHub Actions so a `git push` deploys.
- **Remote Terraform state**: store `terraform.tfstate` in an Azure Storage
  account so a team can collaborate safely.
