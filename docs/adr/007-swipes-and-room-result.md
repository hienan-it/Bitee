# ADR 007: Swipes, the Match and the room result

## Status
Accepted. The solo Match rule is replaced by ADR 014 (P5-1): a like no longer makes a Match, choosing a dish does.

## Context
P1-2b adds `POST /api/v1/rooms/{code}/swipes` (SPEC §4–§5). SPEC fixes the Match rule, the idempotent swipe and the "at most one Match" guard. It leaves open what the endpoint returns, how a duplicate swipe and a swipe in a closed room behave, and how swipes in one room are kept from interleaving.

## Decision
- **One transaction, room row locked.** The swipe starts with `SELECT … FOR UPDATE` on the room (`findByCodeForUpdate`), so swipes in the same room run one at a time. Without it, two members liking the last missing dish at the same time could each count only their own like and both miss the Match (READ COMMITTED). The conditional updates below stay as a second guard.
- **Order of checks**: room exists (404 `ROOM_NOT_FOUND`) → token belongs to the room (403 `NOT_A_MEMBER`) → **already swiped this dish? return the current state, 200** → room is `OPEN` (409 `ROOM_CLOSED`) → not past `expires_at` (409 `ROOM_EXPIRED`) → dish is in the deck (400 `DISH_NOT_IN_DECK`). A missing `X-Member-Token` or field is 400 `INVALID_PARAMETER`.
- **Idempotent swipe**: `INSERT … ON CONFLICT (room_id, member_id, dish_id) DO NOTHING`, not catching the unique violation, because a failed statement aborts the Postgres transaction. A repeated swipe returns 200 even after the room closed (a client retrying the request that made the Match must not see an error). The **first decision on a dish counts**; a later swipe with another `liked` value does not change it.
- **Match**: on a like, if likes for the dish = members, `UPDATE room SET status = 'MATCHED', matched_dish_id = ? WHERE id = ? AND status = 'OPEN'`; only the call that updates 1 row made the Match.
- **Exhaust**: when a member has swiped every card, `finished_at` is set; when no member is unfinished, `OPEN → EXHAUSTED` with the same conditional update. Solo: the first like always matches, so an exhausted solo room has an empty top 3 and the UI says nothing was liked.
- **Top 3**: liked dishes by like count, ties to the dish whose first like came first (lowest swipe id, which is monotonic, rather than `created_at`, which can tie). Returned only when `EXHAUSTED`.
- **Response**: the swipe returns the room state, the same as `GET /rooms/{code}`, now with `members[].swipedCount`, `matchedDish` (or `null`) and `top3` (`[{ dish, likes }]`). The client needs no second request to know the session ended.
- **Expiry is checked, not written**: a swipe after `expires_at` is refused, but the status stays `OPEN` until the expiry job (P3-5) marks it `EXPIRED`.
- **No events yet**: `MATCH` / `RESULT` WebSocket events (SPEC §6) come with group rooms (P3-2, P3-3), published after commit.
- **Package boundary**: the room package reads swipe counts and the top 3 with native SQL in `RoomRepository`, so `room` does not depend on `swipe`; `swipe` depends on `room`.

## Consequences
- Swipes in one room are serialized. A room has at most 6 members, so the lock is never contended for long.
- `ConcurrentSwipeTest` fires 8 likes on different cards of one solo room at once: exactly one Match, one swipe row, 7 × `ROOM_CLOSED`. With the row lock removed it fails, so the test guards the lock. P3-4 adds the multi-member version.
