# ADR 014: Complete the solo journey before group rooms

## Status
Accepted (discussed with the owner on 2026-12-29). Changes the roadmap order, and replaces the solo Match rule of ADR 007 once P5-1 ships.

## Context
`v1.0.0` feels basic to the owner. The swipe works, but little happens around it:
- **Before**: the app knows nothing about the person, and the deck is a plain shuffle.
- **After**: the first like ends the session, so dishes are never compared, and the result is a dead end: a dish name with no way to go and eat it, or cook it.

Group rooms were next (`v1.1.0`). They are a large feature that only pays off once the app is useful to one person, like group orders in a food delivery app.

## Decision
**Order**: decide and find a place (Phase 5, `v1.1.0`) → cook at home (Phase 7, `v1.2.0`) → taste, history and ranking (Phase 6, `v1.3.0`) → Figma design (Phase 4, `v1.4.0`) → group rooms (Phase 3, no version yet). Existing phase and task IDs keep their numbers, because ADRs and release notes refer to them.

**Cards are always dishes**, never restaurants.

**Three decisions per card**

| Decision | Swipe | Button | Key | Effect |
|---|---|---|---|---|
| Pass | left | ✕ | ← | Next card |
| Consider | up | + | ↑ | The card shrinks and flies into the basket icon at the top; its counter goes up |
| Choose | right | ✓ | → | Asks to confirm: "Chốt món này", "Để xem xét", or close and keep the card |

- Up rather than down: dragging down collides with pull-to-refresh, and may close the page inside in-app browsers.
- The buttons are always shown, so no decision depends on discovering a gesture.

**Basket** ("Xem xét"): at most 5 dishes, a limit and not a target. It can be opened at any time to remove dishes, choose one, or spin a wheel (from 2 dishes). The wheel's result is a suggestion: "Chốt" or "Quay lại". Considering a sixth dish puts the card back and opens the basket. _(Changed in v1.2.0, P7-7: the limit is 10, with a switch in the basket to turn it off; the choice is remembered on the device.)_
- The basket lives on the device; the server records the swipe, not the basket.
- It is emptied when a dish is chosen or when the local day changes; the day is checked when the app is opened or comes back to the front, so a session running past midnight is not interrupted. A new round on the same day keeps it. A dish already in it is not added twice.
- An emptied basket goes to **previous baskets**: the last 3 non-empty ones, with their date and the chosen dish if any. Restoring one makes it the current basket without swiping again; a non-empty current basket takes its place in the list, so nothing is lost.
- A basket can therefore hold dishes from earlier rooms, whose rooms may have expired. So a solo choice accepts **any active dish**, not only the current deck, and the client opens a new room when it has no usable one.
- The chosen dish is the Match.

**Eat out or cook** (from `v1.2.0`): a small switch on the swipe screen, not tabs or one mixed deck. Each mode has its own room and deck, and switching back resumes it. The basket is shared, and each dish in it is labelled with its mode. A dish can belong to both modes.
- When cooking, the deck holds only main dishes and one-dish meals. After a main dish is chosen, the app suggests a soup and a vegetable, each replaceable.

**Finding a place = a Google Maps search link** (`https://www.google.com/maps/search/?api=1&query=…`) with no location in the query. Google Maps handles the location, so Bitee asks for no location permission.

**Recipes** come from the owner for now, each with its source. None are generated and presented as real.

**Taste and history stay on the device** (`localStorage`). No login, no user table.

## Not chosen
- **Restaurant list inside Bitee** (browser geolocation + Places API): needs HTTPS, so a domain first, plus an API key and billing. Revisit if the link proves useful.
- **GrabFood / ShopeeFood**: the documented GrabFood API is for merchant and POS partners. No public restaurant search was found for either service. It would need a partnership.

## Consequences
- The realtime/concurrency highlight of the portfolio comes later. The row lock and "at most one Match" guard stay, and now also protect the choice.
- Clearing browser data or changing phone loses the basket, taste and history.
- The catalogue is mostly street food: about 5 of 101 dishes are clearly home-cooked rice dishes, with 1 soup and 1 vegetable. Phase 7 needs new dishes as well as recipes.
- Before group rooms start, revisit the "liked by all" rule: large groups would rarely Match, and one member leaving blocks the room.
