#!/usr/bin/env bash
# Runs ON THE SERVER, from the directory that holds docker-compose.prod.yml and .env
# (~/bitee by default). Called by .github/workflows/deploy.yml; can also be run by hand.
#
#   usage: deploy.sh <tag> <image-prefix> [registry-user]
#   e.g.   deploy.sh v0.0.1 ghcr.io/hienan-it hienan-it
#
# A registry token, if any, is read from stdin (never from arguments, so it does not
# show up in `ps` or shell history). With no token on stdin the images must be public
# or already present.
set -euo pipefail

TAG="${1:?usage: deploy.sh <tag> <image-prefix> [registry-user]}"
IMAGE_PREFIX="${2:?usage: deploy.sh <tag> <image-prefix> [registry-user]}"
REGISTRY_USER="${3:-}"
COMPOSE=(docker compose -f docker-compose.prod.yml)

cd "$(dirname "$0")"

if [[ ! -f .env ]] || ! grep -Eq '^POSTGRES_PASSWORD=.+' .env; then
    echo "deploy: .env with a non-empty POSTGRES_PASSWORD is required in $(pwd) (see docs/DEPLOY.md)" >&2
    exit 1
fi

# Record the deployed images in .env, so a plain `docker compose up -d` on the server
# (or a reboot) keeps running this exact version.
set_env() {
    if grep -q "^$1=" .env; then
        sed -i "s|^$1=.*|$1=$2|" .env
    else
        printf '%s=%s\n' "$1" "$2" >> .env
    fi
}
set_env BACKEND_IMAGE "$IMAGE_PREFIX/bitee-backend:$TAG"
set_env FRONTEND_IMAGE "$IMAGE_PREFIX/bitee-frontend:$TAG"

TOKEN=""
if [[ ! -t 0 ]]; then
    TOKEN="$(cat)"
fi
if [[ -n "$TOKEN" ]]; then
    registry="${IMAGE_PREFIX%%/*}"
    printf '%s' "$TOKEN" | docker login "$registry" -u "${REGISTRY_USER:?registry user required with a token}" --password-stdin >/dev/null
    trap 'docker logout "$registry" >/dev/null 2>&1 || true' EXIT
fi

echo "deploy: pulling $TAG"
"${COMPOSE[@]}" pull --quiet backend nginx

echo "deploy: starting stack (waits for every healthcheck)"
"${COMPOSE[@]}" up -d --wait --remove-orphans

# Keep the disk small: drop images no container uses any more.
docker image prune -f >/dev/null

"${COMPOSE[@]}" ps
echo "deploy: $TAG is up"
