import { describe, expect, it } from 'vitest'
import { swipeDirection } from './swipeDirection'

describe('swipeDirection', () => {
  it('counts a long drag as a swipe to that side', () => {
    expect(swipeDirection(150, 0)).toBe('right')
    expect(swipeDirection(-150, 0)).toBe('left')
  })

  it('counts a short fast flick as a swipe', () => {
    expect(swipeDirection(30, 800)).toBe('right')
    expect(swipeDirection(-30, -800)).toBe('left')
  })

  it('snaps back on a short slow drag', () => {
    expect(swipeDirection(60, 100)).toBeNull()
    expect(swipeDirection(-60, -100)).toBeNull()
    expect(swipeDirection(0, 0)).toBeNull()
  })

  it('ignores a flick against the drag direction', () => {
    expect(swipeDirection(30, -800)).toBeNull()
    expect(swipeDirection(-30, 800)).toBeNull()
  })
})
