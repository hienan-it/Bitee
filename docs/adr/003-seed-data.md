# ADR 003: Seed data conventions

## Status
Accepted

## Context
P0-7 seeds the first 30 dishes and their tags (ROADMAP). SPEC §2 fixes the tag types (`MEAL`, `TASTE`, `STYLE`) and SPEC §8 fixes the placeholder image path, but not the tag set, the language of tag names, how the data is loaded, or how mistakes in it are caught. `CLAUDE.md` forbids passing off invented data or image URLs as real.

## Decision
- **One versioned migration**, `V2__seed_tags_and_dishes.sql`, not a repeatable `R__` script. Seed rows get stable ids, and the deck order depends on ids (SPEC §3). Later changes to the data (P2-1: ~100 dishes, real images) go in new `V{n}` migrations.
- **Tag names are Vietnamese UI copy** (`Bữa sáng`, `Cay`, `Món nước`…), since they are shown as filter chips. 13 tags: 4 `MEAL`, 4 `TASTE`, 5 `STYLE`. Region and price are columns on `dish`, not tags.
- **Dishes are well-known, real Vietnamese dishes**, with short general descriptions. `price_level` is a rough relative estimate (1 = cheap street food, 3 = pricier sit-down), not researched prices.
- **Images are placeholders only**: `/images/placeholder-{ascii-slug}.jpg`. No image files ship yet; the frontend must render a fallback when one is missing. A test enforces the pattern so a real-looking URL cannot slip in unnoticed.
- **Dish–tag pairs are written by name**, not by id, and the migration checks every pair resolves before inserting. A typo fails the whole migration (rolled back) instead of silently dropping a pair.

## Consequences
- Adding or renaming a seeded dish means a new migration, never an edit to V2.
- `SeedDataTest` pins the current shape (30 active dishes, every dish tagged, every tag used, placeholder images). P2-1 updates those expectations when the real catalogue lands.
- Until P2-1, every card shows the same fallback image; that is intended and visible.
- Update (P2-1a): V4 replaces most placeholders with credited Commons photos; the rules for real images are in [ADR 011](./011-dish-images-from-wikimedia-commons.md). P2-1b adds 71 dishes in V5 with the same data rules; `SeedDataTest` now expects 101 active dishes.
