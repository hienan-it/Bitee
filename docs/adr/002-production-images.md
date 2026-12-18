# ADR 002: Production image layout

## Status
Accepted

## Context
P0-4 needs production images for the backend and frontend, with Nginx serving the SPA and reverse-proxying `/api` and `/ws` (SPEC, ROADMAP). `CLAUDE.md` places `nginx.conf` under `infra/`. A few details are not covered by SPEC: where the Nginx config lives at runtime, how the deploy health check reaches the backend, and whether tests run during the image build.

## Decision
- **Two images.** `bitee-backend` (Temurin 21 JRE, non-root, runs the Boot jar) and `bitee-frontend` (Nginx serving the Vite build). Postgres uses the official `postgres:16-alpine` image.
- **Nginx config is baked into the frontend image.** `frontend/Dockerfile` is built with the repository root as context so it can `COPY infra/nginx.conf`. The server then only needs `docker-compose.prod.yml` and `.env`, not extra config files.
- **Single public port.** Only Nginx publishes a port (`HTTP_PORT`, default 80). Postgres and the backend are reachable only on the Compose network.
- **Public health endpoint.** Nginx proxies exactly `/actuator/health` to the backend so the deploy script (P0-6) can poll it from outside. No other actuator endpoint is exposed (`management.endpoints.web.exposure.include=health`). Nginx has its own `/healthz` for its container healthcheck.
- **No tests in the image build.** `./mvnw verify` needs Docker for Testcontainers; it runs in CI (P0-5) instead. The image build runs `package -DskipTests`.
- **Image names are env-driven.** `BACKEND_IMAGE` / `FRONTEND_IMAGE` default to local tags (`bitee-*:local`, built from source with `--build`); on the server they point to GHCR tags.

## Consequences
- One compose file works both locally (`up --build`) and on the server (`pull && up -d`).
- Changing `nginx.conf` requires rebuilding the frontend image (acceptable: it ships with every release anyway).
- `/actuator/health` is publicly readable; it only returns `{"status":"UP"}` plus group names, no details.
- TLS is not handled yet; add it (e.g. a certificate on the host Nginx or Caddy in front) when the domain is known.
