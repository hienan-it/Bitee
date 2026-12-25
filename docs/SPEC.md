# Bitee — MVP Spec

Source of truth for scope. The planning doc ("Bitee - Kế hoạch dự án") is the original; this file is the engineering version of it.

## 1. Product

Helps one person (and later, a group of 2–6) decide what to eat in under 2 minutes by swiping Vietnamese dish cards.

**v1.0.0 launch ships solo only.** Group rooms (invite link, multiple real-time members) are designed below (data model, API, WebSocket) but are built and released as a fast-follow right after launch, not before it — see `docs/ROADMAP.md`.

Core loop:
1. Play solo, or — once group rooms ship post-launch — create a room and share the invite link.
2. Everyone in the room swipes the same deck: right = like, left = skip. (Solo = a room with one member.)
3. The first dish liked by **all** members is the Match, shown at once. For solo, this means your first right-swipe ends the session with that dish.
4. If the deck runs out with no Match, show the top 3 most-liked dishes.

### In MVP (v1.0.0, solo)
- ~100 Vietnamese dishes with image and tags (region, soup/dry, spicy, price level, meal)
- Solo swipe with tag filters
- Match on first like / fallback result: top 3 most-liked if the deck runs out
- No sign-up

### Launching after v1.0.0 (not blocking launch)
- Group rooms — invite link, join with a temporary display name, member token, realtime WebSocket updates across members, concurrency test on simultaneous likes. Already designed in §2–§6 below; see `docs/ROADMAP.md` Phase 3.
- Visual design (v1.2.0) — the owner-approved Figma design applied to every screen, solo and group. Until then the UI is plain and functional. See `docs/ROADMAP.md` Phase 4.

### Not in MVP
Google login, history, favourites, personalised suggestions, AI chat box ("trời mưa, muốn ăn gì nóng"), PWA/native app.

"Explore nearby restaurants" (location-based list of restaurants serving the swiped dish, with ratings) is also out of MVP — see `docs/ROADMAP.md` "After MVP" for details.

## 2. Data model

Six tables. No user table — members join with a display name.

| Table | Columns | Notes |
|---|---|---|
| `dish` | id, name, description, image_url, image_author, image_license, image_license_url, image_source_url, region, price_level, is_active | Seeded by Flyway migration (`R__` or `V` data script). The four `image_*` credit columns are null while the dish uses a placeholder (ADR 011) |
| `tag` | id, name, type (`MEAL`, `TASTE`, `STYLE`) | |
| `dish_tag` | dish_id, tag_id | PK (dish_id, tag_id) |
| `room` | id, code, status (`OPEN`, `MATCHED`, `EXHAUSTED`, `EXPIRED`), filters (jsonb), shuffle_seed, matched_dish_id, created_at, expires_at | `code`: 6-char URL-safe, unique. Expires ~2h after creation |
| `room_member` | id, room_id, display_name, session_token, joined_at, finished_at | `session_token` stored client-side to rejoin; send as `X-Member-Token` header |
| `swipe` | id, room_id, member_id, dish_id, liked, created_at | **Unique (room_id, member_id, dish_id)** |

Suggested enums for `dish.region`: `NORTH`, `CENTRAL`, `SOUTH`, `NATIONWIDE`. `price_level`: 1–3.

Solo mode reuses the same model: a solo session is a room with one member (simplest path; no separate code).

## 3. Room deck & ordering

- Deck = active dishes matching `room.filters`, ordered by id, then shuffled with `new Random(room.shuffle_seed)`. Same seed → same order for every member.
- The deck is computed when the room is created and members fetch it once (`GET /rooms/{code}/deck`). Filters can't change after creation.
- Cap the deck at ~40 cards per room so sessions stay short.

## 4. Match logic

On a like (`POST /rooms/{code}/swipes`, `liked=true`), in one transaction:
1. Insert swipe; on unique-constraint conflict treat as already recorded (idempotent).
2. Count likes for `(room, dish)` and members in the room.
3. If `likes == members` → `UPDATE room SET status='MATCHED', matched_dish_id=? WHERE id=? AND status='OPEN'`. Only if 1 row updated, publish `MATCH` after commit (`@TransactionalEventListener(phase = AFTER_COMMIT)`).

When every member has swiped the whole deck with no Match → status `EXHAUSTED`, publish `RESULT` with top 3 dishes by like count (ties: earliest first-like).

Members who join after swiping has started: allowed only while nobody has finished the deck; they swipe from card 1. (Revisit if it feels wrong in testing.)

A scheduled job marks rooms past `expires_at` as `EXPIRED` (every 5 min).

## 5. API (REST, `/api/v1`)

| Method | Path | Purpose |
|---|---|---|
| GET | `/dishes?tags=...&region=...` | List dishes (solo browsing / debug) |
| GET | `/tags` | Tags grouped by type, for filter UI |
| POST | `/rooms` | Body `{ displayName?, filters?: { tags, regions }, solo }` → 201 `{ code, memberId, memberToken, room }`. Only `solo=true` until Phase 3 |
| POST | `/rooms/{code}/members` | Body `{ displayName }` → `{ memberToken }` |
| GET | `/rooms/{code}` | Room state: status, members + progress, match/result |
| GET | `/rooms/{code}/deck` | Ordered dish cards |
| POST | `/rooms/{code}/swipes` | Body `{ dishId, liked }`; header `X-Member-Token` → 200 room state (same as `GET /rooms/{code}`). Repeating a swipe returns the current state |

**Filters** (`GET /dishes`, and room filters later): tags of the same type are OR-ed, tag types are AND-ed; `region` may repeat and is OR-ed; `NATIONWIDE` dishes only appear when `NATIONWIDE` is asked for. Values may be comma-separated or repeated. Only active dishes, ordered by id. See ADR 005.

**Shapes** (see ADR 005–007): room `{ code, status, filters, deckSize, members: [{ id, displayName, swipedCount, finished }], matchedDish, top3: [{ dish, likes }], createdAt, expiresAt }` (`matchedDish` null unless `MATCHED`, `top3` empty unless `EXHAUSTED`); deck = list of dishes; dish `{ id, name, description, imageUrl, imageCredit: { author, license, licenseUrl, sourceUrl } | null, region, priceLevel, tags: [{ id, name, type }] }`; `GET /tags` → `[{ type, tags: [{ id, name, type }] }]` in the order MEAL, TASTE, STYLE.

**Errors** — body `{ code, message }`:

| Status | `code` | When |
|---|---|---|
| 400 | `UNKNOWN_TAG` | A tag id in the filter does not exist |
| 400 | `INVALID_PARAMETER` | Unparseable/missing parameter or malformed body |
| 400 | `NO_DISHES` | Room filters match no active dish |
| 400 | `DISH_NOT_IN_DECK` | Swiped dish is not a card of the room |
| 403 | `NOT_A_MEMBER` | `X-Member-Token` unknown or of another room |
| 404 | `ROOM_NOT_FOUND` | No room with that code |
| 409 | `ROOM_CLOSED` | New swipe in a room that is not `OPEN` |
| 409 | `ROOM_EXPIRED` | New swipe after `expires_at` |
| 404 | `NOT_FOUND` | Unknown path |
| 429 | `RATE_LIMITED` | Too many room creations or swipes from one IP; `Retry-After` says when to retry (ADR 013) |
| 4xx | status name (e.g. `METHOD_NOT_ALLOWED`) | Other client errors |
| 500 | `INTERNAL_ERROR` | Anything unexpected (details only in server logs) |

## 6. WebSocket

STOMP over `/ws` (SockJS not required). Subscribe `/topic/rooms/{code}`. Server → client events, all shaped `{ type, payload }`:

| type | payload |
|---|---|
| `MEMBER_JOINED` | member { id, displayName } |
| `PROGRESS` | { memberId, swipedCount, deckSize } |
| `MATCH` | dish |
| `RESULT` | top3 dishes with like counts |
| `EXPIRED` | — |

Clients send swipes over REST, not STOMP — simpler to test and retry. On reconnect, the client refetches `GET /rooms/{code}`.

## 7. Non-functional

- Mobile-first UI; must work in mobile browsers (no app/PWA in MVP).
- Basic rate limit on room creation and swipes (per IP): in-memory token bucket, 20 rooms and 120 swipes per minute (ADR 013).
- Actuator `/actuator/health` exposed for the deploy health check; structured JSON logs in prod.

## 8. Open decisions

| Question | Default until decided |
|---|---|
| Dish images: own photos, Unsplash, or AI-generated? | **Decided: Wikimedia Commons** photos with an allowed licence, credited on the card and the "Nguồn ảnh" screen (ADR 011). A dish without a suitable photo keeps `/images/placeholder-{slug}.jpg` |
| Host | **Decided: Contabo VPS** (Ubuntu). The pipeline stays host-agnostic: any Ubuntu + Docker server reachable over SSH works (`docs/DEPLOY.md`) |
| Domain | None yet: served over HTTP on the server IP. HTTPS once a domain is bought |
| Object storage (R2/S3) for images | Not in Phase 0–1; serve static images from Nginx first |
| Visual design (colors, type, components, screens) | Owner designs and approves it in Figma; applied in v1.2.0 (ROADMAP Phase 4). Until then: plain, functional UI with Tailwind defaults |
