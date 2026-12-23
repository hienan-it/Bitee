import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createRoom, getDeck, getRoom, swipe } from './rooms'

export const roomKeys = {
  room: (code: string) => ['rooms', code] as const,
  deck: (code: string) => ['rooms', code, 'deck'] as const,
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

export function useSwipe() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: swipe,
    onSuccess: (room) => queryClient.setQueryData(roomKeys.room(room.code), room),
  })
}
