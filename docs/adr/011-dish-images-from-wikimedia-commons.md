# ADR 011: Dish images from Wikimedia Commons, with credits

## Status
Accepted. The owner reviews the chosen photos after P2-1a lands; a rejected photo is replaced or put back to its placeholder in a later migration.

## Context
P2-1 replaces placeholder images with real ones (SPEC §8). The owner chose to start from a free-licence library and check the photos afterwards. Options:

- **Unsplash / Pexels**: free to use without attribution, but downloading for an app should go through their API (needs an account and key), and both have few photos of specific Vietnamese dishes such as bánh bèo or cháo lòng.
- **Wikimedia Commons**: many photos of Vietnamese dishes, machine-readable licence and author for every file, no key needed. Licences vary per file, and most need attribution.
- Own photos or AI-generated images: not available now; an AI image would show a dish that does not exist.

## Decision
- **Source: Wikimedia Commons only**, one photo per dish, chosen by hand from category and search results. A photo must show the dish itself (not a menu, shop front or raw ingredients).
- **Licence allowlist**: CC0, public domain, CC BY 1.0–4.0, CC BY-SA 1.0–4.0. Never NC (non-commercial) or ND (no derivatives), so the app stays free to deploy anywhere. Licence and author are read again from the Commons API when the file is downloaded, not copied by hand.
- **Only resized and converted**: 800 px wide, WebP quality 80, no crop or edit. The file is the same work at a lower resolution, not an adaptation, so ShareAlike adds no obligation on the app's own code or design.
- **Files live in the frontend**: `frontend/public/images/dishes/{slug}.webp`, served by Nginx (`/images/`, cached for 7 days) and by Vite in development. No object storage yet (SPEC §8).
- **Credits are data**: four nullable columns on `dish` (`image_author`, `image_license`, `image_license_url`, `image_source_url`, migration V3), filled by a data migration (V4). A check constraint makes licence and source come together. The API returns them as `imageCredit` (`null` for a placeholder).
- **Attribution in the UI**: each card shows "Ảnh: author · licence" over the photo (plain text, since the card is dragged); a "Nguồn ảnh" screen, linked from the filter screen, lists every photo with links to the licence text and the Commons page.
- **No photo is better than a wrong one**: a dish without a suitable photo keeps its placeholder and the card's fallback block.

## Consequences
- `SeedDataTest` checks every dish is either a placeholder without credit or a `/images/dishes/*.webp` photo with an allowed licence, a Commons source page and a licence link, and that the file exists in `frontend/public`.
- Adding a photo means: pick it, run the resize, add the file and a row in a new migration. The collection scripts are not part of the repository; the migration is the record.
- P2-1a (this change) covers 28 of the 30 seeded dishes. Still placeholders: lẩu mắm and phở cuốn (no photo on Commons that clearly shows the dish). P2-1b (V5) adds 71 dishes, each with a photo, for 101 in total.
- To review by the owner: hột vịt lộn (balut photographed in the Philippines), bánh canh cua (dish plausible, author field unclear on Commons), cơm gà (busy table); from V5, gà luộc (cut, not a whole plated chicken), bánh mì xíu mại (sandwich photographed abroad), and five small originals (550–683 px wide: vịt quay, miến gà, nem lụi, bánh khoái, bánh cam), which look soft on large screens.
- Photo files are about 70 KB on average (6.7 MB for 99 files); portrait originals stay portrait and the card crops them with `object-cover`.
