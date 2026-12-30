import { AnimatePresence, motion, useMotionValue, useTransform, type MotionValue } from 'motion/react'
import { useCallback, useEffect, useState } from 'react'
import { ApiError } from '../api/client'
import { errorMessage } from '../api/messages'
import { usePick, useSwipe } from '../api/queries'
import type { Dish, Room } from '../api/types'
import { ConfirmChoice } from './ConfirmChoice'
import { DishCard } from './DishCard'
import { swipeDirection, type SwipeDirection } from './swipeDirection'
import { isSwipeHintSeen, markSwipeHintSeen } from './swipeHint'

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

type Decision = 'pass' | 'consider' | 'choose'

const KEYS: Partial<Record<string, SwipeDirection>> = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }

const EXITS: Record<Decision, SwipeDirection> = { pass: 'left', consider: 'up', choose: 'right' }

/**
 * The card stack. Each card is passed (left), considered (up) or chosen (right), by dragging it,
 * with the buttons or with the arrow keys; choosing asks for confirmation first (ADR 014).
 * The card moves on at once; if the server rejects the decision, it comes back.
 */
export function SwipeDeck({ code, memberToken, deck, startIndex, onFinished, onRestart }: SwipeDeckProps) {
  const [index, setIndex] = useState(startIndex)
  const [exitDirection, setExitDirection] = useState<SwipeDirection | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [showHint, setShowHint] = useState(() => !isSwipeHintSeen())
  const [error, setError] = useState<{ message: string; sessionOver: boolean } | null>(null)
  const swipeMutation = useSwipe()
  const pickMutation = usePick()
  const pending = swipeMutation.isPending || pickMutation.isPending
  const card = deck[index]
  const next = deck[index + 1]

  const decide = useCallback(
    (decision: Decision) => {
      if (!card || pending || error?.sessionOver) {
        return
      }
      setError(null)
      setConfirming(false)
      setShowHint(false)
      markSwipeHintSeen()
      setExitDirection(EXITS[decision])
      setIndex((i) => i + 1)
      const callbacks = {
        onSuccess: (room: Room) => {
          if (room.status !== 'OPEN') {
            onFinished(room)
          }
        },
        onError: (e: Error) => {
          setExitDirection(null)
          setIndex(deck.indexOf(card))
          setError({
            message: errorMessage(e),
            sessionOver: e instanceof ApiError && SESSION_OVER.has(e.code),
          })
        },
      }
      if (decision === 'choose') {
        pickMutation.mutate({ code, memberToken, dishId: card.id }, callbacks)
      } else {
        swipeMutation.mutate({ code, memberToken, dishId: card.id, liked: decision === 'consider' }, callbacks)
      }
    },
    [card, pending, error, swipeMutation, pickMutation, code, memberToken, deck, onFinished],
  )

  const locked = pending || Boolean(error?.sessionOver)

  /** What a gesture, button or key asks for. */
  const act = useCallback(
    (direction: SwipeDirection) => {
      if (!card || locked || confirming) return
      if (direction === 'right') setConfirming(true)
      else decide(direction === 'up' ? 'consider' : 'pass')
    },
    [card, locked, confirming, decide],
  )

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const direction = KEYS[event.key]
      if (!direction) return
      event.preventDefault() // the arrow up would also scroll the page
      act(direction)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [act])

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
              onSwipe={act}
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

      {showHint && (
        <p className="text-center text-sm text-gray-500">
          Vuốt trái để bỏ qua, lên để xem xét, phải để chốt.
        </p>
      )}

      <div className="grid w-full grid-cols-3 gap-2">
        <DecisionButton symbol="✕" label="Bỏ qua" disabled={!card || locked} onClick={() => act('left')} />
        <DecisionButton symbol="+" label="Xem xét" disabled={!card || locked} onClick={() => act('up')} />
        <DecisionButton symbol="✓" label="Chốt" primary disabled={!card || locked} onClick={() => act('right')} />
      </div>

      {confirming && card && (
        <ConfirmChoice
          dish={card}
          onChoose={() => decide('choose')}
          onConsider={() => decide('consider')}
          onClose={() => setConfirming(false)}
        />
      )}
    </div>
  )
}

function DecisionButton({
  symbol,
  label,
  primary = false,
  disabled,
  onClick,
}: {
  symbol: string
  label: string
  primary?: boolean
  disabled: boolean
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`flex min-h-14 flex-col items-center justify-center rounded-xl border font-medium disabled:opacity-40 ${
        primary ? 'border-gray-900 bg-gray-900 text-white' : 'border-gray-300 bg-white'
      }`}
    >
      <span aria-hidden="true" className="text-xl leading-6">
        {symbol}
      </span>
      <span className="text-sm">{label}</span>
    </button>
  )
}

const EXIT_POSITIONS = {
  left: { x: -600 },
  up: { y: -600, scale: 0.4 },
  right: { x: 600 },
}

const exitVariants = {
  // No direction: the card is being replaced by the one that comes back after an error.
  exit: (direction: SwipeDirection | null) => ({
    ...(direction ? EXIT_POSITIONS[direction] : { opacity: 0 }),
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
  onSwipe: (direction: SwipeDirection) => void
}) {
  const x = useMotionValue(0)
  const y = useMotionValue(0)
  const rotate = useTransform(x, [-200, 200], [-12, 12])
  // Same rule as swipeDirection: only the longer axis shows its label.
  const horizontal = () => Math.abs(x.get()) >= Math.abs(y.get())
  const chooseHint = useTransform(() => (horizontal() ? fade(x.get()) : 0))
  const passHint = useTransform(() => (horizontal() ? fade(-x.get()) : 0))
  const considerHint = useTransform(() => (horizontal() ? 0 : fade(-y.get())))

  return (
    <motion.div
      className="absolute inset-0 cursor-grab touch-none active:cursor-grabbing"
      style={{ x, y, rotate }}
      drag={!disabled}
      dragSnapToOrigin
      onDragEnd={(_, info) => {
        const direction = swipeDirection(info.offset, info.velocity)
        if (direction) onSwipe(direction)
      }}
      variants={exitVariants}
      exit="exit"
    >
      <DishCard dish={dish} />
      <DragLabel opacity={passHint} className="top-4 right-4 border-red-600 text-red-700">
        BỎ QUA
      </DragLabel>
      <DragLabel opacity={considerHint} className="bottom-4 left-1/2 -translate-x-1/2 border-blue-600 text-blue-700">
        XEM XÉT
      </DragLabel>
      <DragLabel opacity={chooseHint} className="top-4 left-4 border-green-600 text-green-700">
        CHỐT
      </DragLabel>
    </motion.div>
  )
}

/** 0 up to 20 px of drag, then up to 1 at 100 px. */
function fade(distance: number): number {
  return Math.min(Math.max((distance - 20) / 80, 0), 1)
}

function DragLabel({
  opacity,
  className,
  children,
}: {
  opacity: MotionValue<number>
  className: string
  children: string
}) {
  return (
    <motion.span
      style={{ opacity }}
      className={`pointer-events-none absolute rounded-md border-2 bg-white/90 px-2 py-1 font-bold ${className}`}
      aria-hidden="true"
    >
      {children}
    </motion.span>
  )
}
