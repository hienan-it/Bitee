# Bitee — Roadmap

~5–6 h/week → v1.0.0 (solo) launch in ~6 weeks; group rooms ship as a fast-follow (v1.1.0) afterward, not before launch. Every phase ends with a build **running on the server**, not just locally.
Claude: work on the first unchecked task, tick it (`[x]`) when its "Done when" holds, and keep this file in sync.

## Phase 0 — Foundation (weeks 1–2)

- [x] **P0-1 Monorepo skeleton** — `backend/` (Spring Initializr: Web, JPA, WebSocket, Flyway, Actuator, Validation, PostgreSQL, Testcontainers), `frontend/` (Vite React TS + Tailwind), `.gitignore`, `.editorconfig`, English README with stack + how to run.
  Done when: both apps start locally; README run instructions work from a clean clone.
- [x] **P0-2 Local Docker Compose** — `docker-compose.yml` with Postgres 16; backend connects via env vars; Flyway `V1__init.sql` creates all tables from SPEC §2.
  Done when: `docker compose up -d postgres && ./mvnw spring-boot:run` boots with `ddl-auto=validate` and `/actuator/health` is UP.
- [x] **P0-3 Integration-test base** — abstract Testcontainers test class; one test proving migrations apply.
  Done when: `./mvnw verify` green.
- [x] **P0-4 Prod images** — multi-stage Dockerfiles for backend and frontend (frontend served by Nginx, which also reverse-proxies `/api` and `/ws`); `infra/docker-compose.prod.yml`.
  Done when: `docker compose -f infra/docker-compose.prod.yml up` serves the app on :80 locally.
- [x] **P0-5 CI** — GitHub Actions: on PR/push run backend `verify` + frontend lint/test/build.
- [ ] **P0-6 CD** — on tag `v*`: build & push images to GHCR, SSH to VPS, `docker compose pull && up -d`, poll health check. Secrets listed in README.
  Done when: tagging `v0.0.1` deploys and the health endpoint answers on the server. *(Needs VPS — can be done after P0-7 if the server isn't ready.)*
- [ ] **P0-7 Seed first 30 dishes** — tags + 30 dishes as a Flyway data migration, placeholder images (SPEC §8).

## Phase 1 — Solo swiping (weeks 3–4)

- [ ] **P1-1 Dish & tag API** — `GET /dishes` with tag/region filters, `GET /tags`; MockMvc tests.
- [ ] **P1-2 Rooms (solo path)** — `POST /rooms` with `solo=true`, seeded deck, `GET /rooms/{code}/deck`, `POST /swipes`, exhaust → top 3.
- [ ] **P1-3 Swipe UI** — card stack with drag left/right + buttons, Vietnamese copy, mobile-first.
- [ ] **P1-4 Filter + result screens** — tag filter before starting; result screen (match or top 3).
- [ ] **P1-5 Release `v0.1.0`** on the server.

## Phase 2 — Polish & launch (weeks 5–6)

Solo-only launch. Group rooms are deferred to Phase 3, below — don't block this phase on them.

- [ ] **P2-1 Full ~100 dishes** with real images (resolve image decision first).
- [ ] **P2-2 Mobile polish** — test on real phones, loading/empty/error states.
- [ ] **P2-3 Ops** — rate limiting, JSON logs, health check wired to deploy.
- [ ] **P2-4 Release `v1.0.0`** — short demo video, README screenshots, link in CV. Solo swipe only.

## Phase 3 — Realtime group rooms (post-launch, weeks 7–9)

Fast-follow after v1.0.0. This is the concurrency/realtime story — the core technical highlight of the project — so take the extra time to do it well and test it thoroughly.

- [ ] **P3-1 Create/join room** — invite link `/r/{code}`, join with display name, member token in localStorage.
- [ ] **P3-2 WebSocket** — STOMP config, events from SPEC §6, frontend subscription + reconnect refetch.
- [ ] **P3-3 Match logic across members** — per SPEC §4, publish after commit.
- [ ] **P3-4 Concurrency test** — Testcontainers test: N members like the same dish concurrently → exactly one MATCH, room matched once, no duplicate swipes.
- [ ] **P3-5 Fallback + expiry** — top 3 on exhaust, scheduled expiry job.
- [ ] **P3-6 Tech blog post** (English) — e.g. designing realtime rooms with Spring WebSocket.
- [ ] **P3-7 Release `v1.1.0`** — try with roommates and coworkers; log feedback in `docs/feedback.md`.

## After MVP
Login + history, AI suggestions from free text, PWA.

- **Explore nearby restaurants** — on a dish card (or the Match/result screen), an "Explore" option that uses the user's current location (geolocation API) to show a list of nearby restaurants serving that dish, each with a rating. Needs a restaurant data source (e.g. Google Places API) and a `restaurant`/`dish_restaurant` data model; out of scope for MVP since it adds an external dependency and location permissions.
