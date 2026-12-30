import { useMutation, useQueryClient } from '@tanstack/react-query'
import { isSessionOver } from '../api/messages'
import { roomKeys } from '../api/queries'
import { createRoom, pick } from '../api/rooms'
import type { Dish, Room } from '../api/types'
import { NO_FILTERS } from '../filters/filters'
import type { StoredSession } from '../session/storage'

/**
 * Chooses a basket dish. It may come from an earlier session, so when the current one is missing
 * or over, a new room is opened for the choice (ADR 014).
 */
export function useChooseFromBasket(
  session: StoredSession | null,
  onChosen: (room: Room, session: StoredSession) => void,
) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (dish: Dish) => {
      if (session) {
        try {
          return { room: await pickIn(session, dish), session }
        } catch (error) {
          if (!isSessionOver(error)) throw error
        }
      }
      const { code, memberId, memberToken } = await createRoom({ solo: true, filters: NO_FILTERS })
      const fresh = { code, memberId, memberToken }
      return { room: await pickIn(fresh, dish), session: fresh }
    },
    onSuccess: (chosen) => {
      queryClient.setQueryData(roomKeys.room(chosen.room.code), chosen.room)
      onChosen(chosen.room, chosen.session)
    },
  })
}

function pickIn({ code, memberToken }: StoredSession, dish: Dish): Promise<Room> {
  return pick({ code, memberToken, dishId: dish.id })
}
