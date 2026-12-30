import type { Dish } from '../api/types'

// The basket lives on the device, not on the server (ADR 014). Whole dishes are kept, so it can
// be shown without a request.

export const BASKET_LIMIT = 5

const KEY = 'bitee.basket'

export function loadBasket(): Dish[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(isDish).slice(0, BASKET_LIMIT) : []
  } catch {
    // Corrupt or unavailable storage: an empty basket.
    return []
  }
}

export function saveBasket(dishes: Dish[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(dishes))
  } catch {
    // Private mode or full storage: the basket still works, it just won't survive a reload.
  }
}

function isDish(value: unknown): value is Dish {
  const dish = value as Partial<Dish> | null
  return typeof dish?.id === 'number' && typeof dish.name === 'string' && typeof dish.imageUrl === 'string'
}
