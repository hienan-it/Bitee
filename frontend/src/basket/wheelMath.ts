const FULL_TURNS = 5

/** Every slice is equally likely. */
export function pickSlice(count: number, random = Math.random): number {
  return Math.floor(random() * count)
}

/**
 * The next rotation (degrees, clockwise, always growing) that stops with `slice` under the pointer
 * at the top. Slices are laid out clockwise from the top. `random` only varies where inside the
 * slice it stops, away from the edges.
 */
export function rotationTo(slice: number, count: number, current: number, random = Math.random): number {
  const angle = 360 / count
  const point = (slice + 0.5 + (random() - 0.5) * 0.7) * angle
  const missing = (((-point - current) % 360) + 360) % 360
  return current + FULL_TURNS * 360 + missing
}

/** The slice under the pointer at a given rotation. */
export function sliceAt(rotation: number, count: number): number {
  const point = ((-rotation % 360) + 360) % 360
  return Math.floor(point / (360 / count)) % count
}
