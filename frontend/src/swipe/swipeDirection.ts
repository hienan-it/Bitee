export type SwipeDirection = 'left' | 'right'

/** Drag distance (px) past which a released card counts as swiped. */
export const SWIPE_DISTANCE = 100
/** Release speed (px/s) that counts as a flick, even over a short distance. */
export const SWIPE_VELOCITY = 500

/** Decides what a released drag means: a swipe to one side, or `null` to snap back. */
export function swipeDirection(offsetX: number, velocityX: number): SwipeDirection | null {
  if (offsetX > SWIPE_DISTANCE || (offsetX > 0 && velocityX > SWIPE_VELOCITY)) {
    return 'right'
  }
  if (offsetX < -SWIPE_DISTANCE || (offsetX < 0 && velocityX < -SWIPE_VELOCITY)) {
    return 'left'
  }
  return null
}
