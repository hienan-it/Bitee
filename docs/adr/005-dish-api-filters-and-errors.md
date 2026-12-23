# ADR 005: Dish API filters, tag shape and error codes

## Status
Accepted

## Context
P1-1 adds `GET /api/v1/dishes?tags=&region=` and `GET /api/v1/tags` (SPEC §5). SPEC does not say how several tags and regions combine, what `/tags` returns, or which error codes the API uses. The v0.1.0 plan (§4) suggested defaults; this records what was built.

## Decision
- **Filter semantics** (`DishFilter`):
  - Tags of the **same type are OR-ed** ("Bữa sáng" or "Bữa trưa"); **types are AND-ed** (a chosen MEAL tag and a chosen TASTE tag).
  - `region` may repeat and is **OR-ed**. `NATIONWIDE` is a region like any other: those dishes appear only when `NATIONWIDE` is asked for.
  - An omitted parameter means no restriction. Only active dishes are returned, ordered by id.
  - Both parameters accept comma-separated or repeated values (`tags=1,5` or `tags=1&tags=5`).
- **Filtering happens in memory**: active dishes are loaded with their tags in one fetch-join query, then filtered by `DishFilter`. The catalogue is ~100 rows, and this keeps the AND/OR rules in one plain, unit-tested class that room decks (P1-2) reuse. Revisit only if the catalogue grows by orders of magnitude.
- **`GET /tags` shape**: `[{ "type", "tags": [{ "id", "name", "type" }] }]`, groups in the order MEAL, TASTE, STYLE, tags by id. Every type is present even if it had no tags.
- **Dish shape**: `{ id, name, description, imageUrl, region, priceLevel, tags: [{ id, name, type }] }`.
- **Errors**: one `@RestControllerAdvice` (`GlobalExceptionHandler`) returns `{ "code", "message" }`:

  | Case | Status | `code` |
  |---|---|---|
  | Tag id that does not exist | 400 | `UNKNOWN_TAG` |
  | Unparseable or missing parameter, bad body | 400 | `INVALID_PARAMETER` |
  | Unknown path | 404 | `NOT_FOUND` |
  | Other Spring MVC client errors (e.g. wrong method) | their status | status name, e.g. `METHOD_NOT_ALLOWED` |
  | Anything else | 500 | `INTERNAL_ERROR` (logged; no details in the body) |

  Feature errors extend `common.ApiException` (status + code). Messages are English, for developers; the UI maps codes to Vietnamese copy.
- `spring.jpa.open-in-view=false`: services map entities to DTOs inside their transaction.

## Consequences
- A filter that matches nothing returns `200 []` here. Creating a room with such filters is a separate decision for P1-2 (suggested: 400 `NO_DISHES`).
- New error cases add a code to this table and to SPEC §5 rather than inventing ad-hoc bodies.
