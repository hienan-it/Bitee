# ADR 006: Solo rooms and the room deck

## Status
Accepted

## Context
P1-2a adds `POST /api/v1/rooms`, `GET /api/v1/rooms/{code}` and `GET /api/v1/rooms/{code}/deck` for solo play. SPEC §2–§3 fix the tables, the seeded shuffle and the 40-card cap, but not the request and response shapes, how filters are stored, what happens when they match nothing, or how codes and tokens are made. The v0.1.0 plan (§4) suggested some defaults.

## Decision
- **Solo only for now.** `POST /rooms` takes `{ displayName?, filters?, solo }` and `solo` must be `true` (400 `INVALID_PARAMETER` otherwise). Group rooms arrive in Phase 3 and will need their own validation (and probably a `solo` column, so a solo room cannot be joined).
- **Display name** is optional for solo play: blank or missing becomes `Bạn`. It is never shown in solo play, and asking a solo player for a name adds a step for nothing.
- **Filters** are stored in `room.filters` (jsonb) as `{ "tags": [ids], "regions": [...] }`, with the same meaning as `GET /dishes` (ADR 005). They are normalised (sorted, no duplicates) before saving. Unknown tag → 400 `UNKNOWN_TAG`.
- **Filters that match no dish → 400 `NO_DISHES`** at creation, so a room always has at least one card.
- **The deck is not stored.** It is rebuilt on each read from the filters and `shuffle_seed`: active matching dishes ordered by id, `Collections.shuffle(list, new Random(seed))`, first 40 (`Deck`). Same seed → same order for every member. Dish data only changes through migrations (on deploy), and rooms live 2 hours, so a deck can only change if a deploy lands mid-session; that is accepted rather than adding a `room_card` table.
- **Room code**: 6 characters from `ABCDEFGHJKLMNPQRSTUVWXYZ23456789` (no 0/O, 1/I), from `SecureRandom`; retried on the rare collision.
- **Member token**: random UUID in `room_member.session_token`, returned once by `POST /rooms` as `memberToken`; the client keeps it and sends it as `X-Member-Token` (used from P1-2b).
- **Expiry**: `expires_at = created_at + 2h`, from an injected UTC `Clock`. Nothing enforces it yet; the expiry job is P3-5.
- **Responses**: `POST /rooms` → 201 with `Location` and `{ code, memberId, memberToken, room }`; `GET /rooms/{code}` → `room` = `{ code, status, filters, deckSize, members: [{ id, displayName, finished }], createdAt, expiresAt }`; `GET /rooms/{code}/deck` → list of dishes (same shape as `GET /dishes`). Unknown code → 404 `ROOM_NOT_FOUND`.

## Consequences
- `GET /rooms/{code}` and the deck are readable by anyone with the code, like the invite link in Phase 3; only swipes need the member token.
- P1-2b adds swipe progress and the result (match / top 3) to the room response.
