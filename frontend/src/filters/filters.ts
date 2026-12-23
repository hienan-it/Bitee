import type { RoomFilters } from '../api/types'

/** No tags and no regions: every active dish (ADR 005). */
export const NO_FILTERS: RoomFilters = { tags: [], regions: [] }

/** Adds the value if absent, removes it if present. */
export function toggle<T>(values: T[], value: T): T[] {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value]
}
