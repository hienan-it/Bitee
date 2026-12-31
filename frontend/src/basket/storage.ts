import type { Dish } from '../api/types'
import { PREVIOUS_LIMIT, type BasketState, type PreviousBasket } from './basketState'

// The baskets live on the device, not on the server (ADR 014). Whole dishes are kept, so they can
// be shown without a request.

const KEY = 'bitee.basket'

export function loadBasket(): BasketState {
  try {
    const value = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<BasketState> | null
    return {
      day: typeof value?.day === 'string' ? value.day : '',
      dishes: toDishes(value?.dishes),
      previous: Array.isArray(value?.previous)
        ? value.previous.map(toPrevious).filter((b) => b !== null).slice(0, PREVIOUS_LIMIT)
        : [],
      // Baskets saved before the switch existed have no value: the limit applies.
      limited: value?.limited !== false,
    }
  } catch {
    // Corrupt or unavailable storage: an empty basket.
    return { day: '', dishes: [], previous: [], limited: true }
  }
}

export function saveBasket(state: BasketState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state))
  } catch {
    // Private mode or full storage: the basket still works, it just won't survive a reload.
  }
}

function toPrevious(value: Partial<PreviousBasket> | null): PreviousBasket | null {
  const dishes = toDishes(value?.dishes)
  if (typeof value?.day !== 'string' || dishes.length === 0) return null
  return { day: value.day, dishes, chosen: isDish(value.chosen) ? value.chosen : null }
}

function toDishes(value: unknown): Dish[] {
  return Array.isArray(value) ? value.filter(isDish) : []
}

function isDish(value: unknown): value is Dish {
  const dish = value as Partial<Dish> | null | undefined
  return typeof dish?.id === 'number' && typeof dish.name === 'string' && typeof dish.imageUrl === 'string'
}
