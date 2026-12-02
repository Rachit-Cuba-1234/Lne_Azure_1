# LNE Azure exercise: step-by-step (mostly click-through)

## What's in this repo
| Folder | Purpose | Marks |
|---|---|---|
| `apps/` | 3 apps with Dockerfiles: Task Tracker frontend and backend, Notes app | Q1 |
| `terraform/` | Policies, VNet, ACR, **private** AKS, ACI, PostgreSQL + `tasktracker` DB, Key Vault, private endpoints | Q2 |
| `pipelines/01-build-push-images.yml` | Builds the 3 images and pushes them to ACR | Q1 |
| `pipelines/02-infra-terraform.yml` | Runs Terraform | Q2 |
| `pipelines/03-ingress-nginx-helm.yml` | Installs the NGINX ingress controller with Helm | Q3 |
| `pipelines/04-flux-gitops-deploy.yml` + `k8s/apps/` | Sets up Flux GitOps and deploys the apps, with a NetworkPolicy and ingress paths | Q4, Q5 |
| `CREDENTIALS.md` | Credentials sheet to fill in at the end | – |

**How it works:** Browser → Ingress public IP → `/emp` goes to the frontend (nginx). The frontend sends `/emp/api` to the backend ClusterIP service. A NetworkPolicy blocks every other caller. The backend reaches PostgreSQL through a private endpoint. `/to-do` goes to the Notes app.
The AKS cluster is private, so pipelines run kubectl and helm through `az aks command invoke`. You don't need a VM or VPN.

---

## Step 1: Push this folder to GitHub (GitHub Desktop)
1. GitHub Desktop → **File → Add local repository…** → choose this folder (`Lne_Azure_1`).
2. It says "not a Git repository". Click **create a repository** → **Create repository**.
3. Click **Publish repository**. **Untick "Keep this code private"**. Flux reads the repo without credentials. The repo contains no secrets. → **Publish**.

## Step 2: Azure DevOps org and project (browser)
1. Go to https://dev.azure.com → **New organization** → then **New project** (e.g. `lne`, Private).
2. **Organization settings (bottom-left) → Billing → Set up billing** → choose your Azure subscription → Save. This turns on the free Microsoft-hosted pipeline job. Then check **Organization settings → Parallel jobs**: *Microsoft-hosted* should show **1 Free**.

## Step 3: Connect Azure DevOps to Azure (browser)
1. In the project: **Project settings → Service connections → New service connection → Azure Resource Manager → Workload Identity federation (automatic)**.
2. Scope level **Subscription**, pick your subscription, leave the Resource group **empty**.
3. Name it exactly **`azure-sc`**, tick **Grant access permission to all pipelines** → **Save**.
4. Give it Owner rights. It must create role assignments and policy assignments:
   - Open the new connection → **Manage App registration** → copy the **Display name**.
   - Azure Portal → **Subscriptions** → your subscription → **Access control (IAM)** → **Add → Add role assignment**.
   - Tab **Privileged administrator roles** → **Owner** → Next → **Select members** → paste the display name → select it.
   - Conditions tab → choose **"Allow user to assign all roles (highly privileged)"** → **Review + assign**.

## Step 4: Create and run the pipelines (browser), **in this order**
For each file: **Pipelines → New pipeline → GitHub** (authorize the first time) → pick your repo → **Existing Azure Pipelines YAML file** → choose the file → **Run**.
After it's created, rename it via **⋮ → Rename/move**.

| Order | YAML file | Time | What success looks like |
|---|---|---|---|
| 1 | `/pipelines/02-infra-terraform.yml` | ~20–30 min | Ends with `terraform output` values |
| 2 | `/pipelines/01-build-push-images.yml` | ~5 min | 3 green jobs. Portal → ACR → Repositories shows 3 images |
| 3 | `/pipelines/03-ingress-nginx-helm.yml` | ~5 min | Log shows `ingress-nginx-controller  LoadBalancer ... EXTERNAL-IP` |
| 4 | `/pipelines/04-flux-gitops-deploy.yml` | ~5–10 min | Pods `Running`. Portal → AKS → **GitOps** shows `apps` = Compliant |

If a run waits on **"This pipeline needs permission to access a resource"**, click **View → Permit**.

## Step 5: Open the apps
Copy the **EXTERNAL-IP** from the end of the pipeline 3 or 4 log:
- Task Tracker: `http://<EXTERNAL-IP>/emp/`
- Notes app: `http://<EXTERNAL-IP>/to-do/`

## Step 6: Credentials document
1. Portal → Key Vault **lnerb1201-kv** → **Access policies → Create** → Secret permissions **Get, List** → select **your own user** → Create.
2. Open **Secrets** and copy each value into a copy of `CREDENTIALS.md` (keep the filled-in copy **out** of the public repo).

## GitOps demo (optional, for the evaluator)
Edit `k8s/apps/*.yaml` on GitHub (e.g. change `replicas: 1` to `2`) and commit. Flux applies it within about 1 minute, and pipeline 04 also re-runs.

## Shut everything down (stop spending credits)
1. Portal → **Resource groups** → **`lnerb1201-rg`** → **Delete resource group** → type the name → **Delete**. This removes AKS, PostgreSQL, ACR, ACI, Key Vault, the VNet and the public IP. `lnerb1201-aks-nodes-rg` disappears automatically about 10 minutes later. Delete it by hand if it doesn't.
2. Delete **`lnerb1201-tfstate-rg`** the same way, so a rebuild starts clean.
3. Portal → **Policy → Assignments** → delete these 4 (they're free, but a rebuild fails with "already exists" if they're left):
   **Require tag Application on resources**, **Require tag Owner on resources**, **Allowed locations - Central, South, West India**, **Network interfaces should not have public IPs**.
4. Portal → **Key vaults → Manage deleted vaults** → subscription **Azure subscription 1** → tick **`lnerb1201-kv`** → **Purge**. Otherwise the name stays reserved for 7 days.

**Keep** (free): the Azure DevOps org and its pipelines, the GitHub repo, the `VisualStudioOnline-…` resource group (DevOps billing link) and `NetworkWatcherRG`.
**Check:** Portal → **Cost Management → Cost analysis**. The daily cost should be about 0 from the next day.

## Rebuild later (about 45 minutes)
In Azure DevOps, run the pipelines in this order (**Pipelines → open → Run pipeline → Run**):
1. `02-infra-terraform` (~25 min)
2. `01-build-push-images` (~10 min, because the new ACR starts empty)
3. `03-ingress-nginx-helm` (~2 min). **Note the new EXTERNAL-IP**, because the public IP changes.
4. `04-flux-gitops-deploy` (~10 min)

Then open `http://<new IP>/emp/` and `http://<new IP>/to-do/`.
After a rebuild, the PostgreSQL password is new. Re-add your own Key Vault access policy (Step 6) and update your credentials file. Data entered in the apps before the teardown is gone.

## If something fails
| Error in log | Fix |
|---|---|
| `...name is already taken / not available` (ACR, Key Vault, Postgres, storage) | In VS Code press **Ctrl+Shift+H**, replace `lnerb1201` with something unique (e.g. `lne<yourinitials>42`, lowercase letters and digits only). Commit and push in GitHub Desktop, then re-run. |
| `No hosted parallelism has been purchased or granted` | Step 2.2: wait for the grant |
| `AuthorizationFailed` / `policyAssignments/write` | Step 3.4: Owner role is missing |
| `LocationIsOfferRestricted` / quota for PostgreSQL or VMs | Portal → **Help + support** → create a quota or region-access request for Central India |
| Pipeline 03/04 fails right after pipeline 02 | Wait about 5 minutes for AKS to settle, then re-run |
