import { describe, expect, it } from 'vitest'
import { fakeApi } from '../test/fakeApi'
import { getDishes } from './dishes'

describe('getDishes', () => {
  it('asks for every dish when nothing is chosen', async () => {
    const calls = fakeApi({ 'GET /dishes': () => ({ body: [] }) })

    await getDishes({ tags: [], regions: [] })

    expect(calls[0].path).toBe('/dishes')
  })

  it('joins tags with commas and repeats region', async () => {
    const calls = fakeApi({ 'GET /dishes?tags=1%2C5&region=NORTH&region=SOUTH': () => ({ body: [] }) })

    await getDishes({ tags: [1, 5], regions: ['NORTH', 'SOUTH'] })

    expect(calls[0].path).toBe('/dishes?tags=1%2C5&region=NORTH&region=SOUTH')
  })
})
