import { describe, expect, it } from 'vitest'
import { DECK, dish } from '../test/fixtures'
import { basketReducer, isFull, type BasketState } from './basketState'
import { dayLabel, localDay } from './day'
import { loadBasket, saveBasket } from './storage'

const [PHO, BUN_CHA, BANH_CUON] = DECK
const TODAY = '2026-12-30'
const YESTERDAY = '2026-12-29'

const state = (overrides: Partial<BasketState> = {}): BasketState => ({
  day: YESTERDAY,
  dishes: [PHO],
  previous: [],
  limited: true,
  ...overrides,
})
const old = (id: number) => ({ day: '2026-12-01', dishes: [dish(id, `Món ${id}`)], chosen: null })

describe('basketReducer', () => {
  it('dates the basket by its first dish', () => {
    const empty = state({ dishes: [] })
    const started = basketReducer(empty, { type: 'add', dish: PHO, today: TODAY })
    expect(started.day).toBe(TODAY)
    expect(basketReducer(state(), { type: 'add', dish: BUN_CHA, today: TODAY }).day).toBe(YESTERDAY)
  })

  it('keeps a settled basket with the chosen dish', () => {
    const next = basketReducer(state(), { type: 'settle', chosen: BUN_CHA })
    expect(next.dishes).toEqual([])
    expect(next.previous).toEqual([{ day: YESTERDAY, dishes: [PHO], chosen: BUN_CHA }])
  })

  it('puts the basket away on another day only', () => {
    expect(basketReducer(state(), { type: 'open', today: YESTERDAY })).toEqual(state())
    expect(basketReducer(state(), { type: 'open', today: TODAY }).previous).toHaveLength(1)
  })

  it('never keeps an empty basket, and keeps at most 3', () => {
    const empty = state({ dishes: [] })
    expect(basketReducer(empty, { type: 'settle', chosen: PHO }).previous).toEqual([])

    const full = state({ previous: [old(1), old(2), old(3)] })
    const next = basketReducer(full, { type: 'settle', chosen: null })
    expect(next.previous.map((b) => b.dishes[0].id)).toEqual([PHO.id, 1, 2])
  })

  it('swaps on restore, so nothing is lost even with 3 previous baskets', () => {
    const full = state({ dishes: [BANH_CUON], previous: [old(1), old(2), old(3)] })
    const next = basketReducer(full, { type: 'restore', index: 2, today: TODAY })
    expect(next.day).toBe(TODAY)
    expect(next.dishes.map((d) => d.id)).toEqual([3])
    expect(next.previous.map((b) => b.dishes[0].id)).toEqual([BANH_CUON.id, 1, 2])
  })

  it('applies the limit of 10 only while it is on, and drops nothing when turned back on', () => {
    const ten = state({ dishes: Array.from({ length: 10 }, (_, i) => dish(i + 1, `Món ${i + 1}`)) })
    const add = { type: 'add', dish: PHO, today: TODAY } as const
    expect(isFull(ten)).toBe(true)
    expect(basketReducer(ten, add).dishes).toHaveLength(10)

    const eleven = basketReducer(basketReducer(ten, { type: 'limit', limited: false }), add)
    expect(eleven.dishes).toHaveLength(11)
    const limitedAgain = basketReducer(eleven, { type: 'limit', limited: true })
    expect(limitedAgain.dishes).toHaveLength(11)
    expect(isFull(limitedAgain)).toBe(true)
  })

  it('keeps the limit preference when the basket is put away', () => {
    const next = basketReducer(state({ limited: false }), { type: 'settle', chosen: PHO })
    expect(next.limited).toBe(false)
  })
})

describe('days', () => {
  it('uses the local day and names recent ones', () => {
    const now = new Date(2027, 0, 1, 0, 5)
    expect(localDay(now)).toBe('2027-01-01')
    expect(dayLabel('2027-01-01', now)).toBe('Hôm nay')
    expect(dayLabel('2026-12-31', now)).toBe('Hôm qua')
    expect(dayLabel('2026-12-30', now)).toBe('30/12')
  })
})

describe('basket storage', () => {
  it('returns what was saved', () => {
    const saved = state({ previous: [old(1)], limited: false })
    saveBasket(saved)
    expect(loadBasket()).toEqual(saved)
  })

  it('ignores corrupt or foreign data', () => {
    const empty = { day: '', dishes: [], previous: [], limited: true }
    localStorage.setItem('bitee.basket', '{oops')
    expect(loadBasket()).toEqual(empty)
    localStorage.setItem('bitee.basket', JSON.stringify({ dishes: [null, { id: 'x' }, PHO], previous: [null, {}] }))
    expect(loadBasket()).toEqual({ ...empty, dishes: [PHO] })
  })
})
