import type { Dish, ImageCredit, Room, TagGroup } from '../api/types'
import type { BasketState } from '../basket/basketState'
import { localDay } from '../basket/day'
import { saveBasket } from '../basket/storage'

// Test data only: names are seeded dishes, images are the placeholder pattern (ADR 003).
export function dish(id: number, name: string, overrides: Partial<Dish> = {}): Dish {
  return {
    id,
    name,
    description: `Mô tả ${name}`,
    imageUrl: `/images/placeholder-${id}.jpg`,
    imageCredit: null,
    region: 'NORTH',
    priceLevel: 1,
    tags: [{ id: 1, name: 'Bữa sáng', type: 'MEAL' }],
    ...overrides,
  }
}

/** Shaped like a Commons credit; the values are test data, not a real file. */
export const PHOTO_CREDIT: ImageCredit = {
  author: 'Beelerb',
  license: 'CC BY-SA 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  sourceUrl: 'https://commons.wikimedia.org/wiki/File:Example.jpg',
}

export const DECK: Dish[] = [dish(11, 'Phở bò'), dish(12, 'Bún chả'), dish(13, 'Bánh cuốn')]

export function room(overrides: Partial<Room> = {}): Room {
  return {
    code: 'ABC234',
    status: 'OPEN',
    filters: { tags: [], regions: [] },
    deckSize: DECK.length,
    members: [{ id: 7, displayName: 'Bạn', swipedCount: 0, finished: false }],
    matchedDish: null,
    top3: [],
    createdAt: '2026-12-23T00:00:00Z',
    expiresAt: '2026-12-23T02:00:00Z',
    ...overrides,
  }
}

export const TAG_GROUPS: TagGroup[] = [
  {
    type: 'MEAL',
    tags: [
      { id: 1, name: 'Bữa sáng', type: 'MEAL' },
      { id: 2, name: 'Bữa trưa', type: 'MEAL' },
    ],
  },
  { type: 'TASTE', tags: [{ id: 5, name: 'Cay', type: 'TASTE' }] },
  { type: 'STYLE', tags: [{ id: 9, name: 'Món nước', type: 'STYLE' }] },
]

/** Puts a basket on the device, filled today unless said otherwise. */
export function storeBasket(dishes: Dish[], overrides: Partial<BasketState> = {}): void {
  saveBasket({ day: localDay(), dishes, previous: [], limited: true, ...overrides })
}
