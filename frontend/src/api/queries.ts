import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getDishes, getTags } from './dishes'
import { createRoom, getDeck, getRoom, pick, swipe } from './rooms'
import type { RoomFilters } from './types'

export const roomKeys = {
  room: (code: string) => ['rooms', code] as const,
  deck: (code: string) => ['rooms', code, 'deck'] as const,
}

/** Tags only change on deploy. */
export function useTags() {
  return useQuery({ queryKey: ['tags'], queryFn: getTags, staleTime: Infinity })
}

/** Dishes matching the filters; the previous result stays shown while the next one loads. */
export function useMatchingDishes(filters: RoomFilters) {
  return useQuery({
    queryKey: ['dishes', filters],
    queryFn: () => getDishes(filters),
    staleTime: Infinity,
    placeholderData: keepPreviousData,
  })
}

export function useRoom(code: string) {
  return useQuery({ queryKey: roomKeys.room(code), queryFn: () => getRoom(code) })
}

/** A room's deck never changes, so it is fetched once and kept. */
export function useDeck(code: string) {
  return useQuery({ queryKey: roomKeys.deck(code), queryFn: () => getDeck(code), staleTime: Infinity })
}

export function useCreateRoom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createRoom,
    onSuccess: (created) => queryClient.setQueryData(roomKeys.room(created.code), created.room),
  })
}

export function usePick() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: pick,
    onSuccess: (room) => queryClient.setQueryData(roomKeys.room(room.code), room),
  })
}

export function useSwipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: swipe,
    onSuccess: (room) => queryClient.setQueryData(roomKeys.room(room.code), room),
  })
}
