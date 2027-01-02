# Bitee — MVP Spec

Source of truth for scope. The planning doc ("Bitee - Kế hoạch dự án") is the original; this file is the engineering version of it.

## 1. Product

Helps one person (and later, a group of 2–6) decide what to eat in under 2 minutes by swiping Vietnamese dish cards, then go and eat it.

**Solo comes first.** v1.0.0 is live with the swipe only; the next versions complete the journey around it (ADR 014). Group rooms (invite link, multiple real-time members) are designed below but deferred until the solo app works well — see `docs/ROADMAP.md`.

Core loop:
1. **Before**: choose to eat out or cook (v1.2.0). The deck is built from your taste, the meal and what you ate recently (v1.3.0; until then: tag filters and a shuffle).
2. **Swipe** dish cards: left = pass, up = consider, right = choose, each also a button. Cards are always dishes, never restaurants. (Solo = a room with one member.)
3. **Basket**: up to 10 dishes to consider, or no limit if the person turns it off (v1.2.0; 5 in v1.1.0). Remove some, choose one, or spin a wheel. It empties after a choice or on the next day; the last 3 baskets can be restored.
4. The chosen dish is the **Match** (v1.1.0; in v1.0.0 the first right-swipe is the Match).
5. **After**: find a place on Google Maps (v1.1.0), or open the recipe and complete the meal with a soup and a vegetable (v1.2.0). On the next visit, say whether you ate it and liked it (v1.3.0).

Group rooms (deferred): everyone swipes the same deck and the first dish liked by **all** members is the Match; if the deck runs out, show the top 3. This rule is to be revisited before Phase 3 starts.

### In MVP (v1.0.0, solo)
- ~100 Vietnamese dishes with image and tags (region, soup/dry, spicy, price level, meal)
- Solo swipe with tag filters
- Match on first like / fallback result: top 3 most-liked if the deck runs out
- No sign-up

### After v1.0.0, in order
- Decide and find a place (v1.1.0) — three decisions, basket, wheel, Google Maps link. ROADMAP Phase 5.
- Cook at home (v1.2.0) — mode switch, recipes, meal suggestion. ROADMAP Phase 7.
- Taste and history (v1.3.0) — taste profile, context, meal history, ranked deck. Kept in `localStorage`. ROADMAP Phase 6.
- Visual design (v1.4.0) — the owner-approved Figma design applied to every solo screen. Until then the UI is plain and functional. ROADMAP Phase 4.
- Group rooms (deferred) — invite link, join with a temporary display name, member token, realtime WebSocket updates across members, concurrency test on simultaneous likes. Already designed in §2–§6 below; see `docs/ROADMAP.md` Phase 3.

### Not in MVP
Google login, history synced across devices, AI chat box ("trời mưa, muốn ăn gì nóng"), PWA/native app.

A restaurant list inside the app (location-based, with ratings) is also out: v1.1.0 links to Google Maps instead — see `docs/ROADMAP.md` "After MVP" for details.

## 2. Data model

Nine tables. No user table — members join with a display name.

| Table | Columns | Notes |
|---|---|---|
| `dish` | id, name, description, image_url, image_author, image_license, image_license_url, image_source_url, region, price_level, is_active, eat_out | Seeded by Flyway migration (`R__` or `V` data script). The four `image_*` credit columns are null while the dish uses a placeholder (ADR 011) |
| `tag` | id, name, type (`MEAL`, `TASTE`, `STYLE`) | |
| `dish_tag` | dish_id, tag_id | PK (dish_id, tag_id) |
| `recipe` | dish_id, role (`MAIN`, `SOUP`, `VEGETABLE`, `ONE_DISH`), servings_min/max, minutes_min/max, time_note, note, source, source_url | PK dish_id. A dish can be cooked when it has a recipe (ADR 015) |
| `recipe_ingredient` | dish_id, position, name, amount, note | PK (dish_id, position). Amount is text |
| `recipe_step` | dish_id, position, title, instruction | PK (dish_id, position) |
| `room` | id, code, status (`OPEN`, `MATCHED`, `EXHAUSTED`, `EXPIRED`), filters (jsonb), shuffle_seed, matched_dish_id, created_at, expires_at | `code`: 6-char URL-safe, unique. Expires ~2h after creation |
| `room_member` | id, room_id, display_name, session_token, joined_at, finished_at | `session_token` stored client-side to rejoin; send as `X-Member-Token` header |
| `swipe` | id, room_id, member_id, dish_id, liked, created_at | **Unique (room_id, member_id, dish_id)** |

Suggested enums for `dish.region`: `NORTH`, `CENTRAL`, `SOUTH`, `NATIONWIDE`. `price_level`: 1–3.

Solo mode reuses the same model: a solo session is a room with one member (simplest path; no separate code).

## 3. Room deck & ordering

- Deck = active dishes to eat out (`eat_out`; the cooking deck comes with P7-3) matching `room.filters`, ordered by id, then shuffled with `new Random(room.shuffle_seed)`. Same seed → same order for every member.
- The deck is computed when the room is created and members fetch it once (`GET /rooms/{code}/deck`). Filters can't change after creation.
- Cap the deck at ~40 cards per room so sessions stay short.

## 4. Match logic

### Solo: consider and choose (from v1.1.0, P5-1)
- Pass and consider are swipes (`liked=false` / `liked=true`); neither ends the session. If the basket is full, no swipe is sent.
- The basket (max 10 unless the limit is turned off) and the last 3 previous baskets are client state in `localStorage` (rules in ADR 014). The server does not know them or enforce the limit.
- When the deck runs out the room becomes `EXHAUSTED`; choosing from the basket is still possible.
- Choose, in one transaction holding the room row lock: the dish must be active (it may come from an earlier basket, so it need not be in this room's deck) and the room not expired → `UPDATE room SET status='MATCHED', matched_dish_id=? WHERE id=? AND status IN ('OPEN','EXHAUSTED')`. Choosing the same dish again returns the current state; another dish after that is `ROOM_CLOSED`.
- If the current room is closed or expired, the client creates a new one and chooses there. With two modes (v1.2.0) each mode has its own room.

### Group: liked by all (deferred, Phase 3)
Not in the code since P5-1: a like never makes a Match until group rooms return.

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
| GET | `/dishes/{dishId}/recipe` | Recipe of a dish: `{ dishId, role, servings: { min, max }, minutes: { min, max }, timeNote, ingredients: [{ name, amount, note }], steps: [{ title, instruction }], note, source, sourceUrl }` |
| GET | `/tags` | Tags grouped by type, for filter UI |
| POST | `/rooms` | Body `{ displayName?, filters?: { tags, regions }, solo }` → 201 `{ code, memberId, memberToken, room }`. Only `solo=true` until Phase 3 |
| POST | `/rooms/{code}/members` | Body `{ displayName }` → `{ memberToken }` |
| GET | `/rooms/{code}` | Room state: status, members + progress, match/result |
| GET | `/rooms/{code}/deck` | Ordered dish cards |
| POST | `/rooms/{code}/pick` | Body `{ dishId }`; header `X-Member-Token` → 200 room state, `MATCHED` |
| POST | `/rooms/{code}/swipes` | Body `{ dishId, liked }`; header `X-Member-Token` → 200 room state (same as `GET /rooms/{code}`). Repeating a swipe returns the current state |

**Filters** (`GET /dishes`, and room filters later): tags of the same type are OR-ed, tag types are AND-ed; `region` may repeat and is OR-ed; `NATIONWIDE` dishes only appear when `NATIONWIDE` is asked for. Values may be comma-separated or repeated. Only active dishes, ordered by id. See ADR 005.

**Shapes** (see ADR 005–007): room `{ code, status, filters, deckSize, members: [{ id, displayName, swipedCount, finished }], matchedDish, top3: [{ dish, likes }], createdAt, expiresAt }` (`matchedDish` null unless `MATCHED`, `top3` empty unless `EXHAUSTED`; the solo UI shows the basket instead); deck = list of dishes; dish `{ id, name, description, imageUrl, imageCredit: { author, license, licenseUrl, sourceUrl } | null, region, priceLevel, tags: [{ id, name, type }] }`; `GET /tags` → `[{ type, tags: [{ id, name, type }] }]` in the order MEAL, TASTE, STYLE.

**Errors** — body `{ code, message }`:

| Status | `code` | When |
|---|---|---|
| 400 | `UNKNOWN_TAG` | A tag id in the filter does not exist |
| 400 | `INVALID_PARAMETER` | Unparseable/missing parameter or malformed body |
| 400 | `NO_DISHES` | Room filters match no active dish |
| 400 | `DISH_NOT_IN_DECK` | Swiped dish is not a card of the room |
| 400 | `UNKNOWN_DISH` | Chosen dish does not exist or is not active |
| 403 | `NOT_A_MEMBER` | `X-Member-Token` unknown or of another room |
| 404 | `ROOM_NOT_FOUND` | No room with that code |
| 409 | `ROOM_CLOSED` | New swipe in a room that is not `OPEN`, or choosing another dish after the Match |
| 409 | `ROOM_EXPIRED` | New swipe or choice after `expires_at` |
| 404 | `RECIPE_NOT_FOUND` | The dish has no recipe or does not exist |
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
- Basic rate limit on room creation and swipes (per IP): in-memory token bucket, 20 rooms and 120 swipes or choices per minute (ADR 013).
- Actuator `/actuator/health` exposed for the deploy health check; structured JSON logs in prod.

## 8. Open decisions

| Question | Default until decided |
|---|---|
| Dish images: own photos, Unsplash, or AI-generated? | **Decided: Wikimedia Commons** photos with an allowed licence, credited on the card and the "Nguồn ảnh" screen (ADR 011). A dish without a suitable photo keeps `/images/placeholder-{slug}.jpg` |
| Host | **Decided: Contabo VPS** (Ubuntu). The pipeline stays host-agnostic: any Ubuntu + Docker server reachable over SSH works (`docs/DEPLOY.md`) |
| Domain | None yet: served over HTTP on the server IP. HTTPS once a domain is bought. Needed before browser geolocation can be used |
| Finding a place to eat | **Decided: Google Maps search link**, no API key (ADR 014) |
| Recipe source | Owner provides them for now, source recorded; long-term source open |
| Object storage (R2/S3) for images | Not in Phase 0–1; serve static images from Nginx first |
| Visual design (colors, type, components, screens) | Owner designs and approves it in Figma; applied in v1.4.0 (ROADMAP Phase 4). Until then: plain, functional UI with Tailwind defaults |
