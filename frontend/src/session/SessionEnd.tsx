import type { Room } from '../api/types'

/**
 * Minimal end of a session: the Match or "nothing liked". P1-4 replaces it with the result
 * screen (match details, top 3, play again).
 */
export function SessionEnd({ room, onRestart }: { room: Room; onRestart: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      {room.matchedDish ? (
        <>
          <p className="text-sm text-gray-500">Chốt món</p>
          <h1 className="text-2xl font-semibold">{room.matchedDish.name}</h1>
        </>
      ) : (
        <h1 className="text-xl font-semibold">Hết món rồi mà chưa chọn được món nào.</h1>
      )}
      <button type="button" onClick={onRestart} className="min-h-12 rounded-xl border border-gray-300 px-6 text-lg">
        Chơi lại
      </button>
    </div>
  )
}
