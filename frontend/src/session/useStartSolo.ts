import { useCreateRoom } from '../api/queries'
import type { RoomFilters } from '../api/types'
import type { StoredSession } from './storage'

/** Creates a solo room with the given filters and hands its session to `onStarted`. */
export function useStartSolo(onStarted: (session: StoredSession) => void) {
  const createRoom = useCreateRoom()
  return {
    start: (filters: RoomFilters) =>
      createRoom.mutate(
        { solo: true, filters },
        {
          onSuccess: (created) =>
            onStarted({ code: created.code, memberId: created.memberId, memberToken: created.memberToken }),
        },
      ),
    isPending: createRoom.isPending,
    error: createRoom.error,
  }
}
