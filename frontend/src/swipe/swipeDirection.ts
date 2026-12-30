export type SwipeDirection = 'left' | 'up' | 'right'

interface Vector {
  x: number
  y: number
}

/** Drag distance (px) past which a released card counts as swiped. */
export const SWIPE_DISTANCE = 100
/** Release speed (px/s) that counts as a flick, even over a short distance. */
export const SWIPE_VELOCITY = 500

/**
 * Decides what a released drag means: a swipe to one side or up, or `null` to snap back. The axis
 * dragged furthest decides, so a slanted drag has one meaning. Down means nothing (ADR 014).
 */
export function swipeDirection(offset: Vector, velocity: Vector): SwipeDirection | null {
  if (Math.abs(offset.x) >= Math.abs(offset.y)) {
    if (isSwipe(offset.x, velocity.x)) return 'right'
    if (isSwipe(-offset.x, -velocity.x)) return 'left'
    return null
  }
  return isSwipe(-offset.y, -velocity.y) ? 'up' : null
}

function isSwipe(distance: number, speed: number): boolean {
  return distance > SWIPE_DISTANCE || (distance > 0 && speed > SWIPE_VELOCITY)
}
