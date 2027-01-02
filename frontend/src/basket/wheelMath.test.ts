import { describe, expect, it } from 'vitest'
import { labelFit, pickSlice, rotationTo, sliceAt } from './wheelMath'

describe('wheel', () => {
  it('gives every slice the same share of the random range', () => {
    const picks = Array.from({ length: 100 }, (_, i) => pickSlice(5, () => i / 100))
    expect([0, 1, 2, 3, 4].map((slice) => picks.filter((p) => p === slice).length)).toEqual([20, 20, 20, 20, 20])
  })

  it('stops with the picked slice under the pointer, wherever it starts and lands', () => {
    for (const count of [2, 3, 4, 5]) {
      for (let slice = 0; slice < count; slice++) {
        for (const current of [0, 77, 1999.5]) {
          for (const random of [0, 0.5, 0.999]) {
            const rotation = rotationTo(slice, count, current, () => random)
            expect(sliceAt(rotation, count)).toBe(slice)
            expect(rotation - current).toBeGreaterThanOrEqual(5 * 360)
          }
        }
      }
    }
  })
})

describe('labelFit', () => {
  it('keeps the usual size up to 20 slices, then shrinks', () => {
    expect(labelFit(5)).toEqual({ fontSize: 9, maxChars: 18 })
    expect(labelFit(20).fontSize).toBe(9)
    expect(labelFit(40).fontSize).toBeLessThan(9)
  })

  it('leaves room for a readable label on a big wheel', () => {
    for (const count of [10, 20, 40]) expect(labelFit(count).maxChars).toBeGreaterThanOrEqual(12)
  })
})
