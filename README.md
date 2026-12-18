# Bitee

Tinder-style web app for deciding what to eat. Swipe through Vietnamese dish cards and find your Match. Launches solo-first; group rooms (2-6 people over a shared invite link) ship as a fast-follow after v1.0.0 — see `docs/ROADMAP.md`.

Personal side project and portfolio piece. See [`CLAUDE.md`](./CLAUDE.md) for conventions, [`docs/SPEC.md`](./docs/SPEC.md) for product scope and API, [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the phased task list, [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) for the project overview and architecture, and [`docs/releases/v0.0.0.md`](./docs/releases/v0.0.0.md) for the current milestone's progress and plan.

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
- Docker (for the local Postgres instance)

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
