# syntax=docker/dockerfile:1
#
# Build context is the repository root (see infra/docker-compose.prod.yml),
# so this image can bake in infra/nginx.conf.

# ---- Build stage: type-check and bundle the SPA ----
FROM node:22-alpine AS build
WORKDIR /app

COPY frontend/package.json frontend/package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci

COPY frontend/ ./
RUN npm run build

# ---- Runtime stage: Nginx serves the SPA and proxies /api and /ws to the backend ----
FROM nginx:1.28-alpine

COPY infra/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
    CMD wget -qO- http://127.0.0.1/healthz || exit 1
