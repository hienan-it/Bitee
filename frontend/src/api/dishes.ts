import { apiRequest } from './client'
import type { Dish, RoomFilters, TagGroup } from './types'

/** Tags grouped by type, in the order MEAL, TASTE, STYLE (ADR 005). */
export function getTags(): Promise<TagGroup[]> {
  return apiRequest('/tags')
}

/** Active dishes matching the filters: `tags=1,5&region=NORTH&region=SOUTH` (ADR 005). */
export function getDishes(filters: RoomFilters): Promise<Dish[]> {
  const params = new URLSearchParams()
  if (filters.tags.length > 0) {
    params.set('tags', filters.tags.join(','))
  }
  filters.regions.forEach((region) => params.append('region', region))
  const query = params.toString()
  return apiRequest(query ? `/dishes?${query}` : '/dishes')
}
