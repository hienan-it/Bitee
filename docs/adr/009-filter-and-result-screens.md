# ADR 009: Filter and result screens

## Status
Accepted

## Context
P1-4 adds the screen before swiping (filters) and the one after it (result). SPEC §1 asks for tag filters before a solo session and, at the end, the Match or the top 3 most-liked dishes. It does not say how to avoid filters that match nothing, or what "play again" keeps.

## Decision
- **Filters**: one group of toggle chips per tag type from `GET /tags` (MEAL, TASTE, STYLE), with the group labels "Bữa nào?", "Vị gì?" and "Kiểu món", plus the four regions. Chips are buttons with `aria-pressed` and are at least 44 px tall. Nothing chosen means every dish, and the screen says so.
- **Live match count**: every change asks `GET /dishes` with the same filters and shows "N món phù hợp". At 0, start is disabled and the screen suggests choosing fewer filters, so `NO_DISHES` (ADR 006) is normally never hit; if it is, its message is shown. The previous count stays shown while the next one loads.
- **Result**:
  - `MATCHED`: "Chốt món!" with the dish card.
  - `EXHAUSTED` with likes: the top 3, ranked, with like counts.
  - `EXHAUSTED` without likes, which is always the case in solo play: "Hết món rồi mà bạn chưa thích món nào."
  - `EXPIRED`: a short notice.
- **Play again** ("Chơi lại") creates a new solo room with the **same filters** straight from the result screen. **"Đổi bộ lọc"** goes back to the filter screen with those filters already chosen. The filters come from `room.filters`, so this also works after a reload.
- Still no router (ADR 008): `App` switches between filter, swipe and result views from state.

## Consequences
- Each chip tap costs one small `GET /dishes`. Results are cached per filter set, and the catalogue is ~100 dishes.
- Group rooms (Phase 3) can reuse both screens; the top-3 view already handles several likes per dish.
