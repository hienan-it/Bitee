import { useEffect } from 'react'
import { errorMessage } from '../api/messages'
import { useDeck, useRoom } from '../api/queries'
import type { Room } from '../api/types'
import { SwipeDeck } from './SwipeDeck'

interface SwipeScreenProps {
  code: string
  memberId: number
  memberToken: string
  onFinished: (room: Room) => void
  onRestart: () => void
}

/** Loads the room and its deck, then shows the card stack from the first card not yet swiped. */
export function SwipeScreen({ code, memberId, memberToken, onFinished, onRestart }: SwipeScreenProps) {
  const room = useRoom(code)
  const deck = useDeck(code)
  const closedRoom = room.data && room.data.status !== 'OPEN' ? room.data : null

  useEffect(() => {
    if (closedRoom) onFinished(closedRoom)
  }, [closedRoom, onFinished])

  if (room.isPending || deck.isPending || closedRoom) {
    return <p className="text-gray-500">Đang tải món…</p>
  }
  if (room.isError || deck.isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 text-center">
        <p className="text-red-700">{errorMessage(room.error ?? deck.error)}</p>
        <button type="button" onClick={onRestart} className="rounded-lg border border-gray-300 px-4 py-2">
          Bắt đầu lại
        </button>
      </div>
    )
  }

  // Swipes are made in deck order, so this member's swipe count is the next card's position.
  const swiped = room.data.members.find((m) => m.id === memberId)?.swipedCount ?? 0
  return (
    <SwipeDeck
      code={code}
      memberToken={memberToken}
      deck={deck.data}
      startIndex={swiped}
      onFinished={onFinished}
      onRestart={onRestart}
    />
  )
}
