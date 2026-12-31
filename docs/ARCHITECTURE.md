# Bitee — Project Overview & Architecture

One-page summary of what Bitee is, how it is built, and how the parts fit together. For product scope and the API contract see [`SPEC.md`](./SPEC.md); for the task list see [`ROADMAP.md`](./ROADMAP.md); for branches and releases see [`WORKFLOW.md`](./WORKFLOW.md); for each version's progress see [`releases/`](./releases/).

> **Status legend** used below: ✅ exists in the repo today · 🛠 planned (in ROADMAP) · ⏭ post-launch.

## 1. Project at a glance

| | |
|---|---|
| What | Tinder-style "what should we eat?" web app for Vietnamese dishes |
| Goal | Help one person (later a group of 2–6) pick a dish in under 2 minutes |
| Core loop | Swipe right = like, left = skip. Solo: first like is the Match (from `v1.1.0`: left = pass, up = consider, right = choose; the chosen dish is the Match). Group (deferred): first dish liked by **every** member is the Match. Deck runs out → top 3 most-liked |
| Users | Anonymous — no sign-up, no user table. Members are identified by a per-room session token |
| Launch scope | `v1.0.0` = solo only. `v1.1.0` = decide and find a place. Next: cook at home = `v1.2.0`, taste and history = `v1.3.0`, Figma design = `v1.4.0`. Group rooms (realtime) deferred (ADR 014) |
| Nature | Personal side project & portfolio piece: code quality, tests and docs matter as much as features |
| Languages | Code, docs, commits in English; UI copy in Vietnamese |

## 2. Tech stack

| Layer | Tech | Status |
|---|---|---|
| Backend | Java 21, Spring Boot 4.2 (Web MVC, Data JPA, WebSocket/STOMP, Flyway, Actuator, Validation), Maven wrapper | ✅ scaffolded |
| Database | PostgreSQL 16 | ✅ local via Docker Compose |
| Frontend | React + TypeScript + Vite, Tailwind CSS v4 | ✅ scaffolded |
| Frontend libraries | TanStack Query, `motion` · `@stomp/stompjs` | ✅ since `v0.1.0` · 🛠 Phase 3 |
| Tests | JUnit 5, Testcontainers, MockMvc · Vitest + Testing Library (jsdom) · oxlint | ✅ wired, minimal tests |
| Infra | Docker Compose, Nginx, GitHub Actions → VPS over SSH, images on GHCR | ✅ images + prod compose (P0-4), CI (P0-5), CD (P0-6) |

Why Spring Boot 4 and not 3: see [ADR 001](./adr/001-spring-boot-4.md). Production image layout: see [ADR 002](./adr/002-production-images.md). Seed data conventions: see [ADR 003](./adr/003-seed-data.md).

## 3. Repository layout

```
bitee/
├── backend/                         Spring Boot app, package io.github.hienan502.bitee
│   ├── src/main/java/.../bitee/     BiteeApplication.java (feature packages to come)
│   ├── src/main/resources/
│   │   ├── application.properties   datasource from env vars, ddl-auto=validate
│   │   └── db/migration/V1__init.sql
│   └── src/test/java/.../bitee/     Testcontainers config + context-load test
├── frontend/                        React + Vite app (App.tsx placeholder screen)
├── infra/                           docker-compose.prod.yml, nginx.conf, deploy.sh, .env.example
├── docs/                            SPEC, ROADMAP, ARCHITECTURE, WORKFLOW, DESIGN, ADRs, releases/
├── docker-compose.yml               local Postgres 16 on host port 5434
└── README.md
```

## 4. System architecture

### 4.1 Runtime topology (target, production)

```mermaid
flowchart LR
    user["📱 Mobile browser"]

    subgraph vps["VPS (Ubuntu, Docker Compose)"]
        nginx["Nginx<br/>static SPA + reverse proxy"]
        api["Spring Boot API<br/>:8080"]
        db[("PostgreSQL 16")]
    end

    gh["GitHub Actions"] -- "tag v* → build & push" --> ghcr["GHCR images"]
    gh -- "SSH: compose pull && up -d" --> vps
    ghcr -.-> vps

    user -- "HTTPS /" --> nginx
    user -- "/api/v1/*" --> nginx
    user -- "/ws (STOMP)" --> nginx
    nginx -- "proxy /api, /ws" --> api
    api -- "JDBC (Flyway on boot)" --> db
```

- Nginx serves the built frontend and proxies `/api` and `/ws` to the backend, so the browser sees a single origin (no CORS).
- The backend is stateless apart from Postgres (no Redis in MVP). Realtime fan-out uses Spring's in-memory simple broker, which is fine for one backend instance.
- Local dev mirrors this: Vite on `:5173` proxies `/api` and `/ws` to `:8080` (`frontend/vite.config.ts`).

### 4.2 Local development

```mermaid
flowchart LR
    browser["Browser :5173"] --> vite["Vite dev server<br/>proxy /api, /ws"]
    vite --> boot["./mvnw spring-boot:run<br/>:8080"]
    boot --> pg[("docker compose postgres<br/>localhost:5434")]
```

Datasource defaults (`application.properties`): `jdbc:postgresql://localhost:5434/bitee`, user/password `bitee`, overridable with `SPRING_DATASOURCE_*` env vars.

## 5. Backend design

### 5.1 Package by feature

```
io.github.hienan502.bitee
├── dish     Dish, Tag entities · repositories · DishService · DishController (/dishes, /tags) · DTO records
├── room     Room, RoomMember · RoomService (create/join/deck) · RoomController · DTO records
├── swipe    Swipe · SwipeService (record + Match check) · events
├── common   error handling (@RestControllerAdvice), shared DTOs, utils (room code, token)
└── config   WebSocket/STOMP config, scheduling, rate limiting
```

Rules: constructor injection only; `@Transactional` on service methods; controllers return Java-record DTOs, never entities; REST under `/api/v1`; errors as `{ "code", "message" }`; all times `Instant` / `timestamptz` (UTC).

### 5.2 Layering inside a feature

```mermaid
flowchart LR
    c["Controller<br/>(DTO in/out, validation)"] --> s["Service<br/>(@Transactional, business rules)"]
    s --> r["Spring Data repository"]
    r --> db[("Postgres")]
    s -- "ApplicationEvent" --> l["@TransactionalEventListener<br/>(AFTER_COMMIT)"]
    l --> ws["SimpMessagingTemplate<br/>/topic/rooms/{code}"]
```

### 5.3 Data model (V1, V6)

```mermaid
erDiagram
    DISH ||--o{ DISH_TAG : has
    TAG  ||--o{ DISH_TAG : labels
    DISH ||--o| RECIPE : "cooked with"
    RECIPE ||--o{ RECIPE_INGREDIENT : lists
    RECIPE ||--o{ RECIPE_STEP : lists
    ROOM ||--o{ ROOM_MEMBER : contains
    ROOM ||--o{ SWIPE : records
    ROOM_MEMBER ||--o{ SWIPE : makes
    DISH ||--o{ SWIPE : "swiped in"
    DISH |o--o{ ROOM : "matched_dish"

    DISH {
        bigint id PK
        varchar name
        varchar image_url
        varchar region
        smallint price_level
        boolean is_active
        boolean eat_out
    }
    RECIPE {
        bigint dish_id PK
        varchar role
        smallint servings_min
        smallint servings_max
        smallint minutes_min
        smallint minutes_max
        varchar source
    }
    RECIPE_INGREDIENT {
        bigint dish_id PK
        smallint position PK
        varchar name
        varchar amount
    }
    RECIPE_STEP {
        bigint dish_id PK
        smallint position PK
        varchar title
        varchar instruction
    }
    TAG {
        bigint id PK
        varchar name UK
        varchar type
    }
    DISH_TAG {
        bigint dish_id PK
        bigint tag_id PK
    }
    ROOM {
        bigint id PK
        varchar code UK
        varchar status
        jsonb filters
        bigint shuffle_seed
        bigint matched_dish_id FK
        timestamptz expires_at
    }
    ROOM_MEMBER {
        bigint id PK
        bigint room_id FK
        varchar display_name
        varchar session_token UK
        timestamptz finished_at
    }
    SWIPE {
        bigint id PK
        bigint room_id FK
        bigint member_id FK
        bigint dish_id FK
        boolean liked
    }
```

Enforced in SQL: `region ∈ {NORTH, CENTRAL, SOUTH, NATIONWIDE}`, `price_level 1–3`, `tag.type ∈ {MEAL, TASTE, STYLE}`, `room.status ∈ {OPEN, MATCHED, EXHAUSTED, EXPIRED}`, `UNIQUE (room_id, member_id, dish_id)` on `swipe`, indexes on `dish_tag(tag_id)`, `room_member(room_id)`, `swipe(room_id, dish_id)`.

Seed data (`V2__seed_tags_and_dishes.sql`): 13 tags (4 `MEAL`, 4 `TASTE`, 5 `STYLE`, Vietnamese names) and 30 dishes across all regions, with placeholder images `/images/placeholder-{slug}.jpg` until P2-1.

Solo mode is not a separate model: a solo session is a room with one member.

### 5.4 Room lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN: POST /rooms
    OPEN --> MATCHED: every member liked the same dish (conditional UPDATE … WHERE status='OPEN')
    OPEN --> EXHAUSTED: every member swiped the whole deck, no match → top 3
    OPEN --> EXPIRED: scheduled job, now() > expires_at (~2h)
    MATCHED --> [*]
    EXHAUSTED --> [*]
    EXPIRED --> [*]
```

## 6. Key flows

### 6.1 Deck ordering (same for every member)

Active dishes matching `room.filters` → sort by `id` → shuffle with `new Random(room.shuffle_seed)` → cap at ~40 cards. Same seed ⇒ same order; filters are fixed at room creation. Clients fetch it once via `GET /rooms/{code}/deck`.

### 6.2 Swipe & Match (the core concurrency story)

```mermaid
sequenceDiagram
    autonumber
    participant C as Client
    participant API as SwipeService (@Transactional)
    participant DB as Postgres
    participant L as AFTER_COMMIT listener
    participant T as /topic/rooms/{code}

    C->>API: POST /rooms/{code}/swipes {dishId, liked} + X-Member-Token
    API->>DB: INSERT swipe (unique room/member/dish)
    Note over API,DB: conflict ⇒ already recorded, return OK (idempotent)
    alt liked = true
        API->>DB: count likes for (room, dish) and members in room
        opt likes == members
            API->>DB: UPDATE room SET status='MATCHED', matched_dish_id=? WHERE id=? AND status='OPEN'
            Note over API,DB: only the transaction that updates 1 row wins
            API-->>L: publish MatchEvent
        end
    end
    API-->>C: 200
    L->>T: MATCH {dish} (only after commit)
```

Invariants that must stay correct:

1. Every member sees the **same card order** (seeded shuffle).
2. A duplicate swipe is **idempotent**, never an error.
3. A room matches **at most once** — guarded by `status = 'OPEN'` in a conditional update (or a row lock), checked in the same transaction as the like, and covered by a concurrent-likes Testcontainers test (P3-4).

### 6.3 Realtime events (⏭ group rooms)

STOMP over `/ws`, subscribe `/topic/rooms/{code}`, events `{ type, payload }`: `MEMBER_JOINED`, `PROGRESS`, `MATCH`, `RESULT`, `EXPIRED`. Swipes always go over REST (easier to test and retry); on reconnect the client refetches `GET /rooms/{code}`.

## 7. Frontend design

- Function components + hooks; server state in TanStack Query; no global store unless needed.
- API calls live in `frontend/src/api/`; swipe gestures with `motion`; STOMP client with `@stomp/stompjs` (group rooms only).
- Mobile-first: design at 375 px width first.
- Visual design: plain and functional (Tailwind defaults) through `v1.3.0`; the owner-approved Figma design is applied in `v1.4.0` via Tailwind theme tokens and shared components (ROADMAP Phase 4).
- Solo screens (✅ `v0.1.0`): filters → swipe deck → result (Match or top 3), no router yet (ADR 008, 009). Group (🛠 Phase 3): invite link `/r/{code}` → join with display name (member token in `localStorage`).

## 8. Quality, delivery & operations

| Concern | Approach | Status |
|---|---|---|
| Schema | Flyway only, `V{n}__desc.sql`, never edit an applied migration; Hibernate `validate` | ✅ |
| Backend tests | Unit + MockMvc + Testcontainers integration (`./mvnw verify`) | ✅ base (`AbstractIntegrationTest`, `MigrationsTest`) |
| Frontend checks | `npm run lint` (oxlint), `npm run test` (Vitest), `npm run build` (tsc + Vite) | ✅ |
| CI | GitHub Actions on every PR and on push to `main` / `version/**`: backend verify, frontend lint/test/build, Docker images built, started and smoke-tested through Nginx (P2-0) | ✅ `.github/workflows/ci.yml` |
| CD | Tag `vX.Y.Z` on a `version/*` branch → images to GHCR → SSH to VPS → `infra/deploy.sh` (pull + `up --wait`) → health check from outside; manual redeploy/rollback by tag | ✅ live since `v0.0.1` (P0-6) · [DEPLOY](./DEPLOY.md) |
| Health | `/actuator/health` (only endpoint exposed) | ✅ |
| Abuse | Per-IP rate limit on room creation and swipes, 429 `RATE_LIMITED` | ✅ P2-3 · ADR 013 |
| Logs | Structured JSON logs (ECS) in the `prod` profile, checked in CI | ✅ P2-3 · ADR 013 |

## 9. Decisions & open questions

| Topic | Decision / default | Where |
|---|---|---|
| Spring Boot version | 4.x (Initializr no longer serves 3.x) | ADR 001 |
| Group rooms timing | Deferred until the solo journey is complete (Phase 3) | ADR 014 |
| Dish images | Placeholders `/images/placeholder-{slug}.jpg` until decided | SPEC §8 |
| Hosting | Contabo VPS (Ubuntu) over SSH; HTTP on the IP until a domain exists | SPEC §8, DEPLOY |
| Object storage | Not before Phase 2; Nginx serves static images | SPEC §8 |
| Late joiners | Allowed until someone finishes the deck; start from card 1 | SPEC §4 |
