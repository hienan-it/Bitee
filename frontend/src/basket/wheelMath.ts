const FULL_TURNS = 5
/** Where labels start, just inside the rim. */
export const LABEL_RADIUS = 93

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

/**
 * Label size on a wheel of radius 100, and how many characters fit between the rim and the point
 * where neighbouring labels would touch. Labels only shrink from about 20 slices.
 */
export function labelFit(count: number): { fontSize: number; maxChars: number } {
  const fontSize = Math.max(5, Math.min(9, 180 / count))
  const innerRadius = (fontSize * count) / (2 * Math.PI)
  const maxChars = Math.floor((LABEL_RADIUS - innerRadius) / (fontSize * 0.5))
  return { fontSize, maxChars: Math.max(4, Math.min(18, maxChars)) }
}

/** The slice under the pointer at a given rotation. */
export function sliceAt(rotation: number, count: number): number {
  const point = ((-rotation % 360) + 360) % 360
  return Math.floor(point / (360 / count)) % count
}
