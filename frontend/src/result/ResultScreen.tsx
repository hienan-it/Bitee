import { errorMessage } from '../api/messages'
import type { Room, RoomFilters } from '../api/types'
import type { StoredSession } from '../session/storage'
import { useStartSolo } from '../session/useStartSolo'
import { DishCard } from '../swipe/DishCard'

interface ResultScreenProps {
  room: Room
  onStarted: (session: StoredSession) => void
  onChangeFilters: (filters: RoomFilters) => void
}

/**
 * End of a session: the Match, or the top 3 when the deck ran out (SPEC §1, §4). A solo session
 * that ran out has no likes, so its top 3 is empty (ADR 007).
 */
export function ResultScreen({ room, onStarted, onChangeFilters }: ResultScreenProps) {
  const startSolo = useStartSolo(onStarted)

  return (
    <div className="flex w-full flex-col gap-5">
      <Outcome room={room} />

      <div className="flex flex-col gap-2">
        <button
          type="button"
          disabled={startSolo.isPending}
          onClick={() => startSolo.start(room.filters)}
          className="min-h-12 rounded-xl bg-gray-900 text-lg font-medium text-white disabled:opacity-40"
        >
          {startSolo.isPending ? 'Đang chuẩn bị…' : 'Chơi lại'}
        </button>
        <button
          type="button"
          onClick={() => onChangeFilters(room.filters)}
          className="min-h-12 rounded-xl border border-gray-300 text-lg"
        >
          Đổi bộ lọc
        </button>
        {startSolo.error && (
          <p role="alert" className="text-center text-sm text-red-700">
            {errorMessage(startSolo.error)}
          </p>
        )}
      </div>
    </div>
  )
}

function Outcome({ room }: { room: Room }) {
  if (room.status === 'MATCHED' && room.matchedDish) {
    return (
      <section className="flex flex-col gap-3 text-center">
        <h1 className="text-2xl font-semibold">Chốt món!</h1>
        <div className="h-[min(55svh,28rem)] text-left">
          <DishCard dish={room.matchedDish} />
        </div>
      </section>
    )
  }

  if (room.status === 'EXHAUSTED' && room.top3.length > 0) {
    return (
      <section className="flex flex-col gap-3">
        <h1 className="text-center text-2xl font-semibold">Hết món rồi!</h1>
        <p className="text-center text-sm text-gray-500">Các món được thích nhiều nhất:</p>
        <ol className="flex flex-col gap-2">
          {room.top3.map(({ dish, likes }, i) => (
            <li key={dish.id} className="flex items-center gap-3 rounded-xl border border-gray-200 p-3">
              <span className="w-6 text-center text-lg font-semibold text-gray-500">{i + 1}</span>
              <span className="flex-1 font-medium">{dish.name}</span>
              <span className="text-sm text-gray-500">{likes} lượt thích</span>
            </li>
          ))}
        </ol>
      </section>
    )
  }

  if (room.status === 'EXPIRED') {
    return (
      <section className="text-center">
        <h1 className="text-xl font-semibold">Phiên quẹt đã hết hạn.</h1>
      </section>
    )
  }

  return (
    <section className="flex flex-col gap-2 text-center">
      <h1 className="text-xl font-semibold">Hết món rồi mà bạn chưa thích món nào.</h1>
      <p className="text-sm text-gray-500">Chơi lại, hoặc đổi bộ lọc để có món khác.</p>
    </section>
  )
}
