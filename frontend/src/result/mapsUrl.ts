import type { Dish } from '../api/types'

/**
 * A Google Maps search for places serving the dish. No location in the query: Maps then searches
 * near the person, so Bitee never asks for it (ADR 014). "quán" steers the search to eateries,
 * because some dish names alone are ambiguous.
 */
export function mapsSearchUrl(dish: Dish): string {
  return `https://www.google.com/maps/search/?${new URLSearchParams({ api: '1', query: `quán ${dish.name}` })}`
}
