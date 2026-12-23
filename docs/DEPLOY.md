# Bitee — Deploy to a VPS (no domain, HTTP)

Pushing a release tag `vX.Y.Z` deploys Bitee to one VPS: GitHub Actions builds both images, pushes them to GHCR, copies the compose file to the server over SSH and starts the stack. Until a domain exists the app is served over plain HTTP on the server's IP: `http://<server-ip>/`, or `http://<server-ip>:<HTTP_PORT>/` when port 80 is taken by another app on the same server.

Workflow: [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml). Server script: [`infra/deploy.sh`](../infra/deploy.sh). Branches and tags: [WORKFLOW](./WORKFLOW.md).

```mermaid
flowchart LR
    tag["git tag vX.Y.Z<br/>on version/X.Y.Z"] --> build["Actions: build images"]
    build --> ghcr["GHCR<br/>bitee-backend, bitee-frontend"]
    build --> ssh["Actions: SSH to VPS"]
    ssh --> script["~/bitee/deploy.sh<br/>pull + up --wait"]
    ghcr -.-> script
    script --> check["Actions: GET /actuator/health"]
```

## What lives where

| Place | Holds |
|---|---|
| GitHub secrets | How to reach the server: host, SSH user, SSH key, host fingerprint |
| `~/bitee/` on the server | `docker-compose.prod.yml` and `deploy.sh` (copied on every deploy), `.env` (created once by you) |
| `~/bitee/.env` | `POSTGRES_PASSWORD` and optional `HTTP_PORT` (you), `BACKEND_IMAGE` / `FRONTEND_IMAGE` (written by each deploy) |
| Docker volume `bitee_postgres-data` | The database. Survives redeploys; removed only by `docker compose down -v` |

The database password never leaves the server: it is not a GitHub secret.

## One-time server setup

Assumes Ubuntu 22.04 or 24.04 (Contabo default images), and a non-root user, here `deploy`, that you can already log in to with an SSH key.

### 1. Install Docker (as root or with sudo)

```bash
curl -fsSL https://get.docker.com | sudo sh
sudo usermod -aG docker deploy        # deploy can run docker without sudo
docker compose version                 # Compose v2 must be present
```

Log out and back in as `deploy` so the group applies, then check `docker ps` works without sudo.

### 2. Is port 80 free?

```bash
docker ps --format 'table {{.Names}}\t{{.Image}}\t{{.Ports}}' | grep -E ':80->'
sudo ss -ltnp 'sport = :80'
```

No output: Bitee uses port 80. If another app already serves port 80 (for example a Caddy reverse proxy of another project), leave it alone and give Bitee its own port, e.g. `8080`: set `HTTP_PORT=8080` in step 4 and open that port in step 3 instead of 80. The deploy's health check reads `HTTP_PORT` from the server, so nothing changes in GitHub.

### 3. Firewall: only SSH and HTTP

```bash
sudo ufw allow OpenSSH
sudo ufw allow 80/tcp          # or your HTTP_PORT, e.g. 8080/tcp
sudo ufw enable
sudo ufw status
```

Only Nginx publishes a port (`HTTP_PORT`, default 80). Postgres and the backend have no published ports, so they are not reachable from outside even though Docker manages its own firewall rules.

Recommended: disable SSH password login once key login works (`PasswordAuthentication no` in `/etc/ssh/sshd_config`, then `sudo systemctl reload ssh`).

### 4. Create the app folder and `.env` (as `deploy`)

```bash
mkdir -p ~/bitee
printf 'POSTGRES_PASSWORD=%s\n' "$(openssl rand -hex 24)" > ~/bitee/.env
echo 'HTTP_PORT=8080' >> ~/bitee/.env      # only if port 80 is taken (step 2)
chmod 600 ~/bitee/.env
```

Keep a copy of the password in your password manager. Changing it later does not change the password inside an existing database volume.

### 5. A separate SSH key for GitHub Actions (on your computer)

Do not reuse your personal key: this one is stored in GitHub and can be revoked on its own.

```bash
ssh-keygen -t ed25519 -f bitee-deploy -C "github-actions-bitee" -N ""
ssh-copy-id -i bitee-deploy.pub deploy@<server-ip>      # or append the .pub to ~/.ssh/authorized_keys
ssh -i bitee-deploy deploy@<server-ip> 'docker ps'       # must work without a password
```

### 6. The server's host fingerprint (on your computer)

```bash
ssh-keyscan -t ed25519 <server-ip>
```

To be sure the answer comes from your server, compare it with the key on the server: `cat /etc/ssh/ssh_host_ed25519_key.pub`. The key part (after `ssh-ed25519`) must be identical.

## GitHub secrets

Repository → Settings → Secrets and variables → Actions → New repository secret:

| Secret | Value |
|---|---|
| `DEPLOY_HOST` | The server IP, e.g. `203.0.113.10` |
| `DEPLOY_USER` | `deploy` |
| `DEPLOY_SSH_KEY` | Full content of the private key file `bitee-deploy`, including the `BEGIN` / `END` lines |
| `DEPLOY_KNOWN_HOSTS` | The whole line printed by `ssh-keyscan` in step 6 |
| `DEPLOY_PORT` | Optional, only if SSH is not on port 22 |

After adding them, delete the private key file from your computer or keep it in a password manager. No GHCR token is needed: the workflow passes its own short-lived token to the server for each pull.

## Release (deploy a version)

The version branch must have all its tasks merged and a green CI run.

From a computer:

```bash
git switch version/0.0.1 && git pull
git tag -a v0.0.1 -m "Bitee v0.0.1"
git push origin v0.0.1
```

From a phone: GitHub in the browser → Releases → Draft a new release → *Choose a tag*: type `v0.0.1`, *Target*: `version/0.0.1` → Publish release.

Then watch Actions → Deploy. The run is green only when `http://<server-ip>[:HTTP_PORT]/actuator/health` answers `UP` from outside. Open `http://<server-ip>[:HTTP_PORT]/` on your phone.

The first deploy takes longest (images built from scratch, Postgres initialised, Flyway runs V1 and V2).

## Roll back or redeploy

Actions → Deploy → Run workflow → enter an earlier tag, e.g. `v0.0.1`. This skips the build and deploys the images already in GHCR for that tag. Database migrations are not undone: Flyway only moves forward, so a rollback across a migration needs a new fix-forward version instead.

## Look at the server

```bash
cd ~/bitee
docker compose -f docker-compose.prod.yml ps
docker compose -f docker-compose.prod.yml logs -f backend
docker compose -f docker-compose.prod.yml restart backend
grep IMAGE .env                      # which version is deployed
```

## When it fails

| Symptom in the Deploy run | Likely cause |
|---|---|
| `Host key verification failed` | `DEPLOY_KNOWN_HOSTS` is missing or does not match the server |
| `Permission denied (publickey)` | `DEPLOY_SSH_KEY` is not the private half of a key in `~/.ssh/authorized_keys` of `DEPLOY_USER` |
| `permission denied ... docker.sock` | `deploy` is not in the `docker` group, or has not logged in again since |
| `.env with a non-empty POSTGRES_PASSWORD is required` | Step 4 was skipped |
| `Bind for 0.0.0.0:80 failed: port is already allocated` | Another container serves port 80: set `HTTP_PORT` (step 2), open it in `ufw`, re-run the failed jobs |
| `deploy: starting stack` then a container is unhealthy | Read `docker compose ... logs backend` on the server |
| Health check failed, containers healthy | `HTTP_PORT` blocked: `ufw status`, or the provider's firewall panel |

## Later: a domain and HTTPS

Not needed for v0.0.1. When Bitee has a domain: point an `A` record to the server IP and add TLS in front. If the server already runs a reverse proxy on 80/443 (such as another project's Caddy), add a site for the Bitee domain there that proxies to Bitee's `HTTP_PORT`, instead of opening a second public port; otherwise open port 443 and use Caddy or certbot with Nginx. This changes the health check URL in `deploy.yml` to `https://`. Recorded as an open item in ADR 002.
