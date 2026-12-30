# Bitee

[![CI](https://github.com/hienan-it/Bitee/actions/workflows/ci.yml/badge.svg)](https://github.com/hienan-it/Bitee/actions/workflows/ci.yml)

Tinder-style web app for deciding what to eat. Swipe through Vietnamese dish cards, keep a few in a basket, choose one (or let a wheel suggest it) and find a place nearby that serves it. Solo-first: the next versions add home recipes and taste-based decks; group rooms (2-6 people over a shared invite link) come later — see `docs/ROADMAP.md`.

Personal side project and portfolio piece. See [`CLAUDE.md`](./CLAUDE.md) for conventions, [`docs/SPEC.md`](./docs/SPEC.md) for product scope and API, [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the phased task list, [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the project overview and architecture, [`docs/WORKFLOW.md`](./docs/WORKFLOW.md) for branches and releases, and [`docs/releases/`](./docs/releases/) for each version's progress and plan.

## Screenshots

| Filters | Swipe | Basket |
|---|---|---|
| ![Filter screen](./docs/screenshots/1-filters.webp) | ![Swiping a dish card](./docs/screenshots/2-swipe.webp) | ![Dishes under consideration](./docs/screenshots/3-basket.webp) |

| Wheel | Match | Image credits |
|---|---|---|
| ![The wheel suggests a dish](./docs/screenshots/4-wheel.webp) | ![The Match, with a link to nearby places](./docs/screenshots/5-match.webp) | ![Image credits](./docs/screenshots/4-credits.webp) |

Demo (swipe → basket → wheel → Match): [`docs/screenshots/demo-v1.1.0.webp`](./docs/screenshots/demo-v1.1.0.webp). Dish photos are from Wikimedia Commons, credited in the app (see [Image credits](#image-credits)).

## Stack

| Part | Tech |
|---|---|
| Backend | Java 21, Spring Boot 4.x, Maven, Spring Web, Spring Data JPA, Spring WebSocket (STOMP), Flyway, Actuator |
| Database | PostgreSQL 16 |
| Frontend | React 19 + TypeScript + Vite, Tailwind CSS, Vitest + Testing Library |
| Infra | Docker Compose, Nginx, GitHub Actions -> VPS over SSH |

## Prerequisites

- Java 21 JDK
- Node.js 22+
- Docker with Compose v2 (local Postgres, integration tests, production stack)

## Running locally

```bash
# Database
docker compose up -d postgres

# Backend (API on :8080, applies Flyway migrations on boot)
cd backend
./mvnw spring-boot:run

# Backend tests
cd backend
./mvnw verify

# Frontend (UI on :5173, proxies /api and /ws to :8080)
cd frontend
npm install
npm run dev

# Frontend lint, test, build
cd frontend
npm run lint
npm run test
npm run build
```

## Running the production stack locally

Builds both images from source and serves the whole app (SPA + `/api` + `/ws`) through Nginx on port 80. Postgres and the backend are not exposed directly.

```bash
cp infra/.env.example infra/.env      # then set POSTGRES_PASSWORD
docker compose -f infra/docker-compose.prod.yml up --build -d --wait

curl http://localhost/actuator/health # {"status":"UP",...}
docker compose -f infra/docker-compose.prod.yml down
```

If Docker on your machine has used up its `172.17–31` ranges, add `-f infra/docker-compose.local.yml` to these commands: it pins the compose network to `10.250.10.0/24` (the same subnet as the dev `docker-compose.yml`), so Docker cannot pick a `192.168.x` range that hides your LAN or DNS ([ADR 010](./docs/adr/010-fixed-local-docker-subnet.md)).

Set `HTTP_PORT` in `infra/.env` if port 80 is taken. See [ADR 002](./docs/adr/002-production-images.md) for the image layout.

## Deploy

A release tag `vX.Y.Z` on a `version/*` branch builds the images, pushes them to GHCR and deploys them to the VPS over SSH ([`deploy.yml`](./.github/workflows/deploy.yml)). Until there is a domain, the app is served over HTTP on the server IP. Server setup, the required repository secrets (`DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`, optional `DEPLOY_PORT`), releasing from a phone and rollback: [`docs/DEPLOY.md`](./docs/DEPLOY.md).

## Continuous integration

[`.github/workflows/ci.yml`](./.github/workflows/ci.yml) runs on every pull request and every push to `main` or a `version/**` branch:

| Job | What it runs |
|---|---|
| Backend | `./mvnw verify` (unit + Testcontainers integration tests) on Temurin 21 |
| Frontend | `npm ci`, `npm run lint`, `npm run test`, `npm run build` on Node 22 |
| Docker images | Builds the production images, starts them with `up --wait` and runs [`infra/smoke-test.sh`](./infra/smoke-test.sh) through Nginx: app shell, health, tags, and one solo room played to a Match. Nothing is pushed |

## Image credits

Dish photos come from [Wikimedia Commons](https://commons.wikimedia.org/) under CC0, public domain, CC BY or CC BY-SA licences, resized to 800 px wide WebP and otherwise unchanged. Author, licence and source page are stored with each dish, shown on its card and listed on the in-app "Nguồn ảnh" screen. See [ADR 011](./docs/adr/011-dish-images-from-wikimedia-commons.md).
