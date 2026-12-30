# ADR 008: Swipe UI behaviour

## Status
Accepted. "Three ways to swipe" is extended by ADR 014 (P5-2): up = consider, right = choose with confirmation.

## Context
P1-3 builds the card stack on top of the room API (ADR 006, 007). SPEC fixes the gestures (right = like, left = skip) and mobile-first, but not what happens while a swipe is in flight, after a reload, or when a swipe fails.

## Decision
- **The card moves on at once**, and further swipes are locked until the server answers (usually well under 100 ms). This keeps the order of swipes equal to the deck order, so a member's `swipedCount` is also the position of their next card.
- **On failure the card comes back** with a Vietnamese message, and the user swipes it again. Swipes are idempotent on the server, so a retry is always safe. Mutations are not retried automatically.
- **Session over** (`ROOM_NOT_FOUND`, `ROOM_CLOSED`, `ROOM_EXPIRED`, `NOT_A_MEMBER`): swiping stops and only "Bắt đầu lại" is offered.
- **Resume after reload**: `{ code, memberId, memberToken }` is kept in `localStorage` (`bitee.session`). On load, the room is fetched; if it is still `OPEN` the deck resumes at `swipedCount`, otherwise the end screen shows.
- **Three ways to swipe**: drag (released past 100 px or flicked faster than 500 px/s; otherwise the card snaps back), the "Bỏ qua" / "Thích" buttons, which are always shown, and the ← / → keys on desktop.
- **No router yet**: `App` switches between start, swipe and end views from state. The start and end views are minimal stand-ins that P1-4 replaces with the filter and result screens.
- Plain Tailwind defaults only (no visual identity before the Figma design, ROADMAP Phase 4). Missing placeholder images show a grey "Chưa có ảnh" block.

## Consequences
- A swipe costs one round trip before the next one is accepted. Fine on a phone; revisit only if it feels slow on real networks (P2-2).
- Group rooms (Phase 3) can reuse the deck as is. `memberId` is already stored so the right member's progress is used.
