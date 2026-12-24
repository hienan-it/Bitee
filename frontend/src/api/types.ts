// Shapes of the backend API (docs/SPEC.md §5, ADR 005–007).

export type Region = 'NORTH' | 'CENTRAL' | 'SOUTH' | 'NATIONWIDE'
export type TagType = 'MEAL' | 'TASTE' | 'STYLE'
export type RoomStatus = 'OPEN' | 'MATCHED' | 'EXHAUSTED' | 'EXPIRED'

export interface Tag {
  id: number
  name: string
  type: TagType
}

/** Where a dish photo comes from (ADR 011). `null` on a dish that still uses a placeholder. */
export interface ImageCredit {
  author: string | null
  license: string
  licenseUrl: string | null
  sourceUrl: string
}

export interface Dish {
  id: number
  name: string
  description: string | null
  imageUrl: string
  imageCredit: ImageCredit | null
  region: Region
  priceLevel: 1 | 2 | 3
  tags: Tag[]
}

export interface RoomFilters {
  tags: number[]
  regions: Region[]
}

export interface Member {
  id: number
  displayName: string
  swipedCount: number
  finished: boolean
}

export interface RankedDish {
  dish: Dish
  likes: number
}

export interface Room {
  code: string
  status: RoomStatus
  filters: RoomFilters
  deckSize: number
  members: Member[]
  matchedDish: Dish | null
  top3: RankedDish[]
  createdAt: string
  expiresAt: string
}

export interface CreateRoomRequest {
  displayName?: string
  filters?: Partial<RoomFilters>
  solo: true
}

export interface CreateRoomResponse {
  code: string
  memberId: number
  memberToken: string
  room: Room
}

export interface TagGroup {
  type: TagType
  tags: Tag[]
}
