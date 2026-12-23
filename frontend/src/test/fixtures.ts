import type { Dish, Room } from '../api/types'

// Test data only: names are seeded dishes, images are the placeholder pattern (ADR 003).
export function dish(id: number, name: string, overrides: Partial<Dish> = {}): Dish {
  return {
    id,
    name,
    description: `Mô tả ${name}`,
    imageUrl: `/images/placeholder-${id}.jpg`,
    region: 'NORTH',
    priceLevel: 1,
    tags: [{ id: 1, name: 'Bữa sáng', type: 'MEAL' }],
    ...overrides,
  }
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
