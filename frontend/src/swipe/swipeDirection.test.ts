import { describe, expect, it } from 'vitest'
import { swipeDirection } from './swipeDirection'

const still = { x: 0, y: 0 }

describe('swipeDirection', () => {
  it('counts a long drag as a swipe in that direction', () => {
    expect(swipeDirection({ x: 150, y: 0 }, still)).toBe('right')
    expect(swipeDirection({ x: -150, y: 0 }, still)).toBe('left')
    expect(swipeDirection({ x: 0, y: -150 }, still)).toBe('up')
  })

  it('counts a short fast flick as a swipe', () => {
    expect(swipeDirection({ x: 30, y: 0 }, { x: 800, y: 0 })).toBe('right')
    expect(swipeDirection({ x: -30, y: 0 }, { x: -800, y: 0 })).toBe('left')
    expect(swipeDirection({ x: 0, y: -30 }, { x: 0, y: -800 })).toBe('up')
  })

  it('snaps back on a short slow drag', () => {
    expect(swipeDirection({ x: 60, y: 0 }, { x: 100, y: 0 })).toBeNull()
    expect(swipeDirection({ x: 0, y: -60 }, { x: 0, y: -100 })).toBeNull()
    expect(swipeDirection(still, still)).toBeNull()
  })

  it('ignores a flick against the drag direction', () => {
    expect(swipeDirection({ x: 30, y: 0 }, { x: -800, y: 0 })).toBeNull()
    expect(swipeDirection({ x: 0, y: -30 }, { x: 0, y: 800 })).toBeNull()
  })

  it('gives a slanted drag the meaning of its longer axis', () => {
    expect(swipeDirection({ x: 120, y: -200 }, still)).toBe('up')
    expect(swipeDirection({ x: 200, y: -120 }, still)).toBe('right')
  })

  it('ignores dragging down', () => {
    expect(swipeDirection({ x: 0, y: 300 }, { x: 0, y: 900 })).toBeNull()
  })
})
