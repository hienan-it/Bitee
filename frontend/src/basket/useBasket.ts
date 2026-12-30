import { useCallback, useEffect, useState } from 'react'
import type { Dish } from '../api/types'
import { BASKET_LIMIT, loadBasket, saveBasket } from './storage'

export interface Basket {
  dishes: Dish[]
  has: (dishId: number) => boolean
  isFull: boolean
  /** No effect when the dish is already in, or the basket is full. */
  add: (dish: Dish) => void
  remove: (dishId: number) => void
  clear: () => void
}

/** The dishes under consideration, at most {@link BASKET_LIMIT}; survives a reload. */
export function useBasket(): Basket {
  const [dishes, setDishes] = useState<Dish[]>(loadBasket)

  useEffect(() => saveBasket(dishes), [dishes])

  const add = useCallback((dish: Dish) => {
    setDishes((current) =>
      current.length >= BASKET_LIMIT || current.some((d) => d.id === dish.id) ? current : [...current, dish],
    )
  }, [])
  const remove = useCallback((dishId: number) => setDishes((current) => current.filter((d) => d.id !== dishId)), [])
  const clear = useCallback(() => setDishes([]), [])

  return {
    dishes,
    has: (dishId) => dishes.some((d) => d.id === dishId),
    isFull: dishes.length >= BASKET_LIMIT,
    add,
    remove,
    clear,
  }
}
