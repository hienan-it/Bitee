# CLAUDE.md — Bitee

Tinder-style "what should we eat?" web app for Vietnamese dishes. One person swipes a deck, chooses a dish (the **Match**), then finds a place to eat it or cooks it. Group rooms (2–6 people) are deferred until the solo journey is complete (ADR 014). Personal side project and portfolio piece — code quality, tests and README matter as much as features.

Read these before starting any task:
- `docs/SPEC.md` — product scope, data model, Match logic, API contract
- `docs/ROADMAP.md` — phased task list. Work on the **first unchecked task** unless told otherwise, and tick it when done.
- `docs/WORKFLOW.md` — branches, pull requests and release tags.
- `docs/releases/vX.Y.Z.md` — progress and plan of the version in progress.

## Stack

| Part | Tech |
|---|---|
| Backend | Java 21, Spring Boot 4.x, Maven, Spring Web, Spring Data JPA, Spring WebSocket (STOMP), Flyway, Actuator |
| Database | PostgreSQL 16 |
| Frontend | React 19 + TypeScript + Vite, Tailwind CSS, TanStack Query, `@stomp/stompjs`, `motion` (swipe gestures) |
| Tests | JUnit 5, Testcontainers (Postgres), MockMvc; Vitest + Testing Library on the frontend |
| Infra | Docker Compose, Nginx, GitHub Actions → VPS over SSH |

No Redis, no auth, no user table in the MVP; basket, taste and history stay in `localStorage`. Cards are always dishes, never restaurants. Do not add dependencies outside this list without asking.

## Repo layout

```
bitee/
├── backend/            Spring Boot app (package root: io.github.hienan502.bitee)
│   └── src/main/java/.../{dish,room,swipe,common,config}/   feature packages
├── frontend/           React + Vite app
├── infra/              docker-compose.prod.yml, nginx.conf, deploy scripts
├── docs/               SPEC.md, ROADMAP.md, ADRs (docs/adr/NNN-title.md)
├── docker-compose.yml  local dev: postgres (+ backend/frontend optional)
└── README.md           English, portfolio-facing
```

Package by feature (`dish`, `room`, `swipe`), not by layer. Each feature holds its entity, repository, service, controller and DTOs.

## Commands

```bash
docker compose up -d postgres                 # local DB
cd backend && ./mvnw spring-boot:run          # API on :8080
cd backend && ./mvnw verify                   # unit + integration tests (needs Docker)
cd frontend && npm install && npm run dev     # UI on :5173, proxies /api and /ws to :8080
cd frontend && npm run lint && npm run test && npm run build
```

Run the relevant test and build commands before calling a task done.

## Docker network & mạng công ty

Máy Ubuntu vào mạng công ty qua `eno1` (802.1x), LAN `192.168.10.0/24`, DNS `192.168.20.102`. Đã từng mất DNS vì một Docker bridge chiếm `192.168.16.0/20`, trùm lên IP của DNS.

1. Trước khi tạo network hoặc `docker compose up` một project mới: kiểm tra chỉ đọc bằng `ip route`, `docker network ls`, `docker network inspect` (xem subnet).
2. Không tạo network trùng `192.168.0.0/16` hay bất kỳ route nào đang có. Nếu Docker có thể tự cấp dải trùng: đề xuất khai báo subnet cụ thể trong compose và hỏi trước khi sửa.
3. Sau khi tạo network: `ip route get 192.168.20.102` phải ra `dev eno1`. Nếu ra `br-*`: dừng, báo lại, chỉ được gỡ network vừa tạo.
4. Phải hỏi trước khi: xóa/prune network, container, volume; `docker compose down`; restart Docker; sửa `/etc/docker/daemon.json`, DNS, NetworkManager hoặc route. Khi hỏi, nêu rõ lệnh, container bị ảnh hưởng và cách hoàn tác.
5. Không dùng `down -v`, `docker system prune`, `docker volume prune`.
6. Lỗi DNS: chẩn đoán bằng lệnh chỉ đọc trước; không tự đổi DNS sang `8.8.8.8`.

## Conventions

- **Schema changes only via Flyway** (`backend/src/main/resources/db/migration/V{n}__{desc}.sql`). Never edit an applied migration; add a new one. `spring.jpa.hibernate.ddl-auto=validate`.
- **DTOs at the API boundary** (Java records). Never return JPA entities from controllers.
- REST under `/api/v1`. WebSocket endpoint `/ws`, topics `/topic/rooms/{code}`. Error body: `{ "code": "ROOM_NOT_FOUND", "message": "..." }` via one `@RestControllerAdvice`.
- Constructor injection only; `@Transactional` on service methods, not controllers.
- Times in UTC (`Instant` / `timestamptz`).
- Frontend: function components + hooks, server state in TanStack Query, no global store unless needed. API calls live in `frontend/src/api/`. UI is **mobile-first** (design at 375px width first). Visual design comes only from the owner-approved Figma (ROADMAP Phase 4, links in `docs/DESIGN.md`); before that keep the UI plain and functional and don't invent a visual identity.
- Code, comments, commits, README in **English**. UI copy in **Vietnamese**.
- Commits: Conventional Commits (`feat(room): ...`, `fix(swipe): ...`). One task from ROADMAP ≈ one or a few commits.
- Branches (see `docs/WORKFLOW.md`, ADR 004): `main` is frozen at 0.0.0. Each version lives on `version/X.Y.Z`, created from the previous version branch. Each ROADMAP task gets `feature/<task-id>` (e.g. `feature/P1-1`) from the current version branch and is merged back **through a pull request** once CI is green. Never commit to `main` or push directly to `version/*`.
- Releases: when every task of a version is merged, tag the version branch tip `vX.Y.Z`; the tag triggers deploy. Do not tag or push tags unless asked.

## Things that must stay correct

- Every member of a room sees the **same card order**: shuffle once with a seed stored on the room.
- `swipe` has a unique constraint on `(room_id, member_id, dish_id)`; a duplicate swipe is idempotent, not an error.
- The Match is decided in the same transaction as the like (or, from P5-1, the solo choice), and a room can match **at most once** (guard on `room.status = OPEN`, use a conditional update or row lock). This is the core concurrency story of the project — cover it with an integration test that fires concurrent likes (and choices).

## Working style

- Small, reviewable steps. If a task looks bigger than ~half a day, propose splitting it first.
- When a decision isn't covered by SPEC, pick the simplest option, note it in a short ADR under `docs/adr/`, and mention it in your summary.
- Don't invent dish data, recipes or image URLs pretending they're real; use clearly marked placeholders until real assets exist.
