import { AnimatePresence, motion, useMotionValue, useTransform } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { errorMessage } from '../api/messages'
import { usePick, useSwipe } from '../api/queries'
import type { Dish, Room } from '../api/types'
import { DishCard } from './DishCard'
import { swipeDirection } from './swipeDirection'

/** Errors after which swiping on cannot work: the only way out is a new session. */
const SESSION_OVER = new Set(['ROOM_NOT_FOUND', 'ROOM_CLOSED', 'ROOM_EXPIRED', 'NOT_A_MEMBER'])

interface SwipeDeckProps {
  code: string
  memberToken: string
  deck: Dish[]
  /** Cards already swiped (e.g. before a reload); the deck resumes after them. */
  startIndex: number
  /** Called with the room state once it leaves OPEN (Match or deck exhausted). */
  onFinished: (room: Room) => void
  onRestart: () => void
}

/**
 * The card stack: drag the top card left (skip) or right (like), or use the buttons or the
 * arrow keys. A like chooses the dish at once; considering it first comes with P5-2 (ADR 014).
 * The card moves on at once; if the server rejects the decision, it comes back.
 */
export function SwipeDeck({ code, memberToken, deck, startIndex, onFinished, onRestart }: SwipeDeckProps) {
  const [index, setIndex] = useState(startIndex)
  const [exitDirection, setExitDirection] = useState(0)
  const [error, setError] = useState<{ message: string; sessionOver: boolean } | null>(null)
  const swipeMutation = useSwipe()
  const pickMutation = usePick()
  const pending = swipeMutation.isPending || pickMutation.isPending
  const card = deck[index]
  const next = deck[index + 1]

  const decide = useCallback(
    (liked: boolean) => {
      if (!card || pending || error?.sessionOver) {
        return
      }
      setError(null)
      setExitDirection(liked ? 1 : -1)
      setIndex((i) => i + 1)
      const callbacks = {
        onSuccess: (room: Room) => {
          if (room.status !== 'OPEN') {
            onFinished(room)
          }
        },
        onError: (e: Error) => {
          setExitDirection(0)
          setIndex(deck.indexOf(card))
          setError({
            message: errorMessage(e),
            sessionOver: e instanceof ApiError && SESSION_OVER.has(e.code),
          })
        },
      }
      if (liked) {
        pickMutation.mutate({ code, memberToken, dishId: card.id }, callbacks)
      } else {
        swipeMutation.mutate({ code, memberToken, dishId: card.id, liked: false }, callbacks)
      }
    },
    [card, pending, error, swipeMutation, pickMutation, code, memberToken, deck, onFinished],
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'ArrowLeft') decide(false)
      if (event.key === 'ArrowRight') decide(true)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [decide])

  const locked = pending || Boolean(error?.sessionOver)

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <p className="text-sm text-gray-500" aria-live="polite">
        {Math.min(index + 1, deck.length)} / {deck.length}
      </p>

      <div className="relative h-[min(62svh,30rem)] w-full">
        {next && (
          <div className="absolute inset-0 scale-95 opacity-60" aria-hidden="true">
            <DishCard dish={next} />
          </div>
        )}
        <AnimatePresence custom={exitDirection}>
          {card && (
            <DraggableCard
              key={card.id}
              dish={card}
              disabled={locked}
              onSwipe={(direction) => decide(direction === 'right')}
            />
          )}
        </AnimatePresence>
        {!card && (
          <div className="absolute inset-0 flex items-center justify-center text-gray-500">Đang chốt kết quả…</div>
        )}
      </div>

      {error && (
        <div role="alert" className="flex flex-col items-center gap-2 text-center text-sm text-red-700">
          <p>{error.message}</p>
          {error.sessionOver && (
            <button type="button" onClick={onRestart} className="min-h-11 rounded-xl border border-gray-300 px-4 text-gray-900">
              Bắt đầu lại
            </button>
          )}
        </div>
      )}

      <div className="flex w-full gap-3">
        <button
          type="button"
          onClick={() => decide(false)}
          disabled={!card || locked}
          className="min-h-12 flex-1 rounded-xl border border-gray-300 bg-white text-lg font-medium disabled:opacity-40"
        >
          Bỏ qua
        </button>
        <button
          type="button"
          onClick={() => decide(true)}
          disabled={!card || locked}
          className="min-h-12 flex-1 rounded-xl bg-gray-900 text-lg font-medium text-white disabled:opacity-40"
        >
          Thích
        </button>
      </div>
    </div>
  )
}

const exitVariants = {
  exit: (direction: number) => ({
    x: direction * 600,
    opacity: direction === 0 ? 0 : 1,
    transition: { duration: 0.25 },
  }),
}

function DraggableCard({
  dish,
  disabled,
  onSwipe,
}: {
  dish: Dish
  disabled: boolean
  onSwipe: (direction: 'left' | 'right') => void
}) {
  const x = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-12, 12])
  const likeHint = useTransform(x, [20, 100], [0, 1])
  const skipHint = useTransform(x, [-100, -20], [1, 0])

  return (
    <motion.div
      className="absolute inset-0 cursor-grab active:cursor-grabbing"
      style={{ x, rotate }}
      drag={disabled ? false : 'x'}
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.9}
      onDragEnd={(_, info) => {
        const direction = swipeDirection(info.offset.x, info.velocity.x)
        if (direction) onSwipe(direction)
      }}
      variants={exitVariants}
      exit="exit"
    >
      <DishCard dish={dish} />
      <motion.span
        style={{ opacity: likeHint }}
        className="pointer-events-none absolute top-4 left-4 rounded-md border-2 border-green-600 px-2 py-1 font-bold text-green-700"
        aria-hidden="true"
      >
        THÍCH
      </motion.span>
      <motion.span
        style={{ opacity: skipHint }}
        className="pointer-events-none absolute top-4 right-4 rounded-md border-2 border-red-600 px-2 py-1 font-bold text-red-700"
        aria-hidden="true"
      >
        BỎ QUA
      </motion.span>
    </motion.div>
  )
}
