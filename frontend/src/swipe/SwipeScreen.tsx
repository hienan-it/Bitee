import { useEffect } from 'react'
import { useDeck, useRoom } from '../api/queries'
import type { Room } from '../api/types'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'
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
    return <LoadingState label="Đang tải món…" />
  }
  if (room.isError || deck.isError) {
    return (
      <ErrorState
        error={room.error ?? deck.error}
        onRetry={() => {
          if (room.isError) room.refetch()
          if (deck.isError) deck.refetch()
        }}
        onRestart={onRestart}
      />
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
