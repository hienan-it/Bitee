import { useCallback, useEffect, useReducer } from 'react'
import type { Dish } from '../api/types'
import { BASKET_LIMIT, basketReducer, type PreviousBasket } from './basketState'
import { localDay } from './day'
import { loadBasket, saveBasket } from './storage'

export interface Basket {
  dishes: Dish[]
  previous: PreviousBasket[]
  has: (dishId: number) => boolean
  isFull: boolean
  /** No effect when the dish is already in, or the basket is full. */
  add: (dish: Dish) => void
  remove: (dishId: number) => void
  /** Empties the basket after a choice, keeping it among the previous ones. */
  settle: (chosen: Dish | null) => void
  /** Makes a previous basket the current one; the current one takes its place. */
  restore: (index: number) => void
}

/**
 * The dishes under consideration and the last few baskets; survives a reload. A basket from an
 * earlier day is put away when the app is opened or comes back to the front, not in the middle
 * of a session that runs past midnight.
 */
export function useBasket(): Basket {
  const [state, dispatch] = useReducer(basketReducer, null, () =>
    basketReducer(loadBasket(), { type: 'open', today: localDay() }),
  )

  useEffect(() => saveBasket(state), [state])

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === 'visible') dispatch({ type: 'open', today: localDay() })
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  return {
    dishes: state.dishes,
    previous: state.previous,
    has: (dishId) => state.dishes.some((d) => d.id === dishId),
    isFull: state.dishes.length >= BASKET_LIMIT,
    add: useCallback((dish) => dispatch({ type: 'add', dish, today: localDay() }), []),
    remove: useCallback((dishId) => dispatch({ type: 'remove', dishId }), []),
    settle: useCallback((chosen) => dispatch({ type: 'settle', chosen }), []),
    restore: useCallback((index) => dispatch({ type: 'restore', index, today: localDay() }), []),
  }
}
