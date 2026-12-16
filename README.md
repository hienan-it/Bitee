# Bitee

Tinder-style web app for deciding what to eat. Swipe through Vietnamese dish cards solo or with a group (2-6 people) over a shared invite link; the first dish everyone likes is a **Match**.

Personal side project and portfolio piece. See [`CLAUDE.md`](./CLAUDE.md) for conventions, [`docs/SPEC.md`](./docs/SPEC.md) for product scope and API, and [`docs/ROADMAP.md`](./docs/ROADMAP.md) for the phased task list.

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
- Docker (for the local Postgres instance, see `docker-compose.yml` once added in Phase 0)

## Running locally

```bash
# Backend (API on :8080) - requires PostgreSQL running, see docker-compose.yml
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

> Docker Compose for local PostgreSQL and the Flyway schema migration are added in the next roadmap task (P0-2). Until then, the backend compiles but fails to start without a configured datasource.
