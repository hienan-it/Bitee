# ADR 012: Loading, error and offline states

## Status
Accepted

## Context
P2-2 asks for clear loading, empty and error states on every screen, retry on network errors and touch targets of at least 44 px, checked on phones. Before it, each screen had its own wording and buttons; a failed session load only offered "Bắt đầu lại", which throws the session away even when the network was the only problem, and TanStack Query's default of three retries kept a dead connection on "Đang tải…" for several seconds.

## Decision
- **Two shared components** in `frontend/src/ui/`: `LoadingState` (spinner and label, `role="status"`) and `ErrorState` (Vietnamese message, `role="alert"`, optional "Thử lại" and a way out).
- **Retry only when it can help**: "Thử lại" shows for no response (`NETWORK_ERROR`) or a 5xx (`isRetryable`). A client error such as `ROOM_EXPIRED` would fail the same way, so only the way out is offered.
- **Queries retry once**, then show the error. Swipes are still never retried automatically: the card comes back and the user swipes again (ADR 008).
- **Offline banner** from the browser's `online`/`offline` events. Queries refetch on reconnect by themselves, so the banner has no button.
- **Card layout**: the text keeps its natural height, the description is clamped to 3 lines and the photo takes the rest, so nothing is cut mid-line on a 375 × 667 screen.
- **Touch targets**: every button and link is at least 44 px tall (`min-h-11`), including the links on "Nguồn ảnh"; buttons use `touch-action: manipulation`.

## Consequences
- New screens use `LoadingState`/`ErrorState` instead of their own markup.
- Checked by emulating an iPhone SE and a Pixel 7 against the production build with a mocked API: no tap target under 44 px, no text cut. The owner still checks on real phones before the release (P2-2 "Done when").
