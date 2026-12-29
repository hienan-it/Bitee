import { apiRequest } from './client'
import type { CreateRoomRequest, CreateRoomResponse, Dish, Room } from './types'

export const MEMBER_TOKEN_HEADER = 'X-Member-Token'

export function createRoom(request: CreateRoomRequest): Promise<CreateRoomResponse> {
  return apiRequest('/rooms', { method: 'POST', body: request })
}

export function getRoom(code: string): Promise<Room> {
  return apiRequest(`/rooms/${encodeURIComponent(code)}`)
}

export function getDeck(code: string): Promise<Dish[]> {
  return apiRequest(`/rooms/${encodeURIComponent(code)}/deck`)
}

export interface PickInput {
  code: string
  memberToken: string
  dishId: number
}

/** Chooses the dish to eat: it becomes the Match. Repeating the same choice is harmless. */
export function pick({ code, memberToken, dishId }: PickInput): Promise<Room> {
  return apiRequest(`/rooms/${encodeURIComponent(code)}/pick`, {
    method: 'POST',
    headers: { [MEMBER_TOKEN_HEADER]: memberToken },
    body: { dishId },
  })
}

export interface SwipeInput {
  code: string
  memberToken: string
  dishId: number
  liked: boolean
}

/** Records a swipe; resolves to the room state after it. Repeating a swipe is harmless. */
export function swipe({ code, memberToken, dishId, liked }: SwipeInput): Promise<Room> {
  return apiRequest(`/rooms/${encodeURIComponent(code)}/swipes`, {
    method: 'POST',
    headers: { [MEMBER_TOKEN_HEADER]: memberToken },
    body: { dishId, liked },
  })
}
