# Bitee — Roadmap

~5–6 h/week → v1.0.0 (solo) launch in ~6 weeks; group rooms ship as a fast-follow (v1.1.0) afterward, not before launch; the owner-approved Figma design is applied to every screen in v1.2.0. Every phase ends with a build **running on the server**, not just locally.
Claude: work on the first unchecked task, tick it (`[x]`) when its "Done when" holds, and keep this file in sync.

Each version has its own branch and tag ([WORKFLOW](./WORKFLOW.md)); each task is built on `feature/<task-id>` and merged into its version branch by pull request.

| Version | Branch | Tasks | Status |
|---|---|---|---|
| 0.0.0 | `main` (frozen) | P0-1 … P0-5, P0-7 | Done |
| 0.0.1 | `version/0.0.1` | P0-6 | Done, released 2026-12-23 |
| 0.1.0 | `version/0.1.0` | Phase 1 | Done, released 2026-12-24 ([notes](./releases/v0.1.0.md)) |
| 1.0.0 | `version/1.0.0` | Phase 2 | In progress ([plan](./releases/v1.0.0.md)) |
| 1.1.0 | `version/1.1.0` | Phase 3 | Planned |
| 1.2.0 | `version/1.2.0` | Phase 4 | Planned, gated on the Figma design |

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
- [x] **P0-6 CD** *(v0.0.1)* — on tag `v*`: build & push images to GHCR, SSH to VPS, `docker compose pull && up -d`, poll health check. Secrets listed in README.
  Done when: tagging `v0.0.1` deploys and the health endpoint answers on the server. *(Needs VPS — can be done after P0-7 if the server isn't ready.)*
- [x] **P0-7 Seed first 30 dishes** — tags + 30 dishes as a Flyway data migration, placeholder images (SPEC §8).

## Phase 1 — Solo swiping (weeks 3–4)

- [x] **P1-1 Dish & tag API** — `GET /dishes` with tag/region filters, `GET /tags`; MockMvc tests.
- [x] **P1-2 Rooms (solo path)** — `POST /rooms` with `solo=true`, seeded deck, `GET /rooms/{code}/deck`, `POST /swipes`, exhaust → top 3.
  - [x] **P1-2a Rooms + deck** — `POST /rooms` (`solo=true`), `GET /rooms/{code}`, `GET /rooms/{code}/deck` in seeded order, ≤ 40 cards; `NO_DISHES`, `ROOM_NOT_FOUND`.
  - [x] **P1-2b Swipes + result** — `POST /rooms/{code}/swipes` with `X-Member-Token`, idempotent swipe, first like → `MATCHED` (conditional update), exhaust → `EXHAUSTED` + top 3.
- [x] **P1-3 Swipe UI** — card stack with drag left/right + buttons, Vietnamese copy, mobile-first.
- [x] **P1-4 Filter + result screens** — tag filter before starting; result screen (match or top 3).
- [x] **P1-5 Release `v0.1.0`** on the server.

## Phase 2 — Polish & launch (weeks 5–6)

Solo-only launch. Group rooms are deferred to Phase 3, below — don't block this phase on them.

- [x] **P2-0 Image smoke test in CI** — start the production stack in CI and call the API through Nginx, so a backend that cannot start fails the build instead of the deploy.
- [ ] **P2-1 Full ~100 dishes** with real images (resolve image decision first). Split in two:
  - [x] **P2-1a Image pipeline** — credit columns, `imageCredit` in the API, credit line and "Nguồn ảnh" screen, Commons photos for the 30 seeded dishes (ADR 011).
  - [x] **P2-1b ~70 more dishes** with photos, same rules (V5: 71 dishes, 101 in total).
  - [ ] **P2-1c Last two placeholders** — lẩu mắm and phở cuốn have no suitable Commons photo; owner's own photos or a later find. Moved to `v1.1.0`.
- [ ] **P2-2 Mobile polish** — test on real phones, loading/empty/error states. Code done (ADR 012) and shipped in `v1.0.0`; ticked once the owner has checked it on real phones.
- [x] **P2-3 Ops** — rate limiting, JSON logs (health check already wired to deploy in P0-6). ADR 013.
- [x] **P2-4 Release `v1.0.0`** — short demo video, README screenshots, link in CV. Solo swipe only. Demo is an animated WebP; the CV link is the owner's.

## Phase 3 — Realtime group rooms (post-launch, weeks 7–9)

Fast-follow after v1.0.0. This is the concurrency/realtime story — the core technical highlight of the project — so take the extra time to do it well and test it thoroughly.

- [ ] **P3-1 Create/join room** — invite link `/r/{code}`, join with display name, member token in localStorage.
- [ ] **P3-2 WebSocket** — STOMP config, events from SPEC §6, frontend subscription + reconnect refetch.
- [ ] **P3-3 Match logic across members** — per SPEC §4, publish after commit.
- [ ] **P3-4 Concurrency test** — Testcontainers test: N members like the same dish concurrently → exactly one MATCH, room matched once, no duplicate swipes.
- [ ] **P3-5 Fallback + expiry** — top 3 on exhaust, scheduled expiry job.
- [ ] **P3-6 Tech blog post** (English) — e.g. designing realtime rooms with Spring WebSocket.
- [ ] **P3-7 Release `v1.1.0`** — try with roommates and coworkers; log feedback in `docs/feedback.md`.

## Phase 4 — Apply the Figma design (after v1.1.0, ~weeks 10–13)

Until this phase the UI stays **plain and functional**: Tailwind defaults, clear layout, usable at 375px, no invented visual identity (colors, illustrations, branding). Phase 4 replaces it with the design the owner reviews and approves in Figma, for solo and group screens at once. Logic, API and data do not change here; only presentation.

**Gate:** Phase 4 starts only when P4-1 is done. If the design is late, it does not block anything before it.

- [ ] **P4-1 Approved design handed over** *(owner)* — Figma file with every screen at 375px (filter, swipe deck, match, top-3 result, create/join room, waiting/progress, loading/empty/error states), plus variables for colors, type, spacing, radii. Record the file and frame links in `docs/DESIGN.md`.
  Done when: owner marks the design approved in `docs/DESIGN.md`.
- [ ] **P4-2 Design tokens** — map Figma variables to the Tailwind theme (`@theme` in `frontend/src/index.css`): colors, fonts, type scale, spacing, radii, shadows. No hard-coded hex values in components.
- [ ] **P4-3 Shared components** — button, tag chip, dish card, header, dialog/sheet built from the tokens, with Vitest + Testing Library tests for behaviour (not pixels).
- [ ] **P4-4 Solo screens** — filter, swipe deck, match and top-3 result per the design, including gestures and transitions shown in Figma.
- [ ] **P4-5 Group-room screens** — create/join, waiting room with member progress, match/result, expired room.
- [ ] **P4-6 Visual QA** — compare each screen with its Figma frame on real phones (375px and one larger size); accessibility pass (contrast, touch targets ≥ 44px, focus states). Design questions go back to the owner, not guessed.
- [ ] **P4-7 Release `v1.2.0`** — refresh README screenshots and the demo video with the new design.

## After MVP
Login + history, AI suggestions from free text, PWA.

- **Explore nearby restaurants** — on a dish card (or the Match/result screen), an "Explore" option that uses the user's current location (geolocation API) to show a list of nearby restaurants serving that dish, each with a rating. Needs a restaurant data source (e.g. Google Places API) and a `restaurant`/`dish_restaurant` data model; out of scope for MVP since it adds an external dependency and location permissions.
