import type { Dish } from '../api/types'

export const BASKET_LIMIT = 5
/** How many earlier baskets can be restored. */
export const PREVIOUS_LIMIT = 3

export interface PreviousBasket {
  /** Local day it was filled, `YYYY-MM-DD`. */
  day: string
  dishes: Dish[]
  /** The dish chosen while this was the basket, if any. */
  chosen: Dish | null
}

export interface BasketState {
  /** Local day the basket was started or restored. */
  day: string
  dishes: Dish[]
  /** Newest first; never contains an empty basket. */
  previous: PreviousBasket[]
}

export type BasketAction =
  | { type: 'add'; dish: Dish; today: string }
  | { type: 'remove'; dishId: number }
  /** A dish was chosen: the basket is done with. */
  | { type: 'settle'; chosen: Dish | null }
  /** The app was opened or came back to the front: yesterday's basket is done with. */
  | { type: 'open'; today: string }
  /** Swaps an earlier basket with the current one. */
  | { type: 'restore'; index: number; today: string }

export function basketReducer(state: BasketState, action: BasketAction): BasketState {
  switch (action.type) {
    case 'add':
      if (state.dishes.length >= BASKET_LIMIT || state.dishes.some((d) => d.id === action.dish.id)) return state
      return {
        ...state,
        day: state.dishes.length === 0 ? action.today : state.day,
        dishes: [...state.dishes, action.dish],
      }
    case 'remove':
      return { ...state, dishes: state.dishes.filter((d) => d.id !== action.dishId) }
    case 'settle':
      return archive(state, action.chosen)
    case 'open':
      return state.day === action.today ? state : archive(state, null)
    case 'restore': {
      const restored = state.previous[action.index]
      if (!restored) return state
      const others = { ...state, previous: state.previous.filter((_, i) => i !== action.index) }
      return { ...archive(others, null), day: action.today, dishes: restored.dishes }
    }
  }
}

/** Moves the current dishes, if any, to the front of the previous baskets. */
function archive(state: BasketState, chosen: Dish | null): BasketState {
  if (state.dishes.length === 0) return state
  const { day, dishes, previous } = state
  return { day, dishes: [], previous: [{ day, dishes, chosen }, ...previous].slice(0, PREVIOUS_LIMIT) }
}
