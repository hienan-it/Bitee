import { errorMessage } from '../api/messages'
import { useCreateRoom } from '../api/queries'
import type { StoredSession } from './storage'

/**
 * Starts a solo session over the whole catalogue. P1-4 replaces this with the filter screen.
 */
export function StartScreen({ onStarted }: { onStarted: (session: StoredSession) => void }) {
  const createRoom = useCreateRoom()

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <h1 className="text-2xl font-semibold">Bitee</h1>
      <p className="text-sm text-gray-500">Quẹt món, chọn ăn gì trong 2 phút.</p>
      <button
        type="button"
        disabled={createRoom.isPending}
        onClick={() =>
          createRoom.mutate(
            { solo: true },
            {
              onSuccess: (created) =>
                onStarted({ code: created.code, memberId: created.memberId, memberToken: created.memberToken }),
            },
          )
        }
        className="min-h-12 rounded-xl bg-gray-900 px-6 text-lg font-medium text-white disabled:opacity-40"
      >
        {createRoom.isPending ? 'Đang chuẩn bị…' : 'Bắt đầu quẹt'}
      </button>
      {createRoom.isError && (
        <p role="alert" className="text-sm text-red-700">
          {errorMessage(createRoom.error)}
        </p>
      )}
    </div>
  )
}
