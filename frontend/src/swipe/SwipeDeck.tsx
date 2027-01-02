import { AnimatePresence, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from 'motion/react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { errorMessage, isSessionOver } from '../api/messages'
import { usePick, useSwipe } from '../api/queries'
import type { Dish, Room } from '../api/types'
import { BasketButton } from '../basket/BasketButton'
import type { Basket } from '../basket/useBasket'
import { ConfirmChoice } from './ConfirmChoice'
import { DishCard } from './DishCard'
import { swipeDirection, type SwipeDirection } from './swipeDirection'
import { isSwipeHintSeen, markSwipeHintSeen } from './swipeHint'

interface SwipeDeckProps {
  code: string
  memberToken: string
  deck: Dish[]
  /** Cards already swiped (e.g. before a reload); the deck resumes after them. */
  startIndex: number
  basket: Basket
  /** True while the basket is open: the keys must not swipe behind it. */
  paused: boolean
  /** Opens the basket; `waiting` is a dish that did not fit in it. */
  onOpenBasket: (waiting?: Dish) => void
  /** Called with the room state once it leaves OPEN (Match or deck exhausted). */
  onFinished: (room: Room) => void
  onRestart: () => void
}

type Decision = 'pass' | 'consider' | 'choose'

const KEYS: Partial<Record<string, SwipeDirection>> = { ArrowLeft: 'left', ArrowUp: 'up', ArrowRight: 'right' }

/** Where a decided card goes; `null` fades it out in place. */
type Exit = { x: number; y?: number; scale?: number; opacity?: number } | null

/**
 * The card stack. Each card is passed (left), considered (up) or chosen (right), by dragging it,
 * with the buttons or with the arrow keys; choosing asks for confirmation first (ADR 014).
 * Considered cards fly into the basket; when it is full, the card stays and the basket opens.
 * The card moves on at once; if the server rejects the decision, it comes back.
 */
export function SwipeDeck({
  code,
  memberToken,
  deck,
  startIndex,
  basket,
  paused,
  onOpenBasket,
  onFinished,
  onRestart,
}: SwipeDeckProps) {
  const [index, setIndex] = useState(startIndex)
  const [exit, setExit] = useState<Exit>(null)
  const [confirming, setConfirming] = useState(false)
  const [showHint, setShowHint] = useState(() => !isSwipeHintSeen())
  const [error, setError] = useState<{ message: string; sessionOver: boolean } | null>(null)
  const reduceMotion = useReducedMotion()
  const cardArea = useRef<HTMLDivElement>(null)
  const basketButton = useRef<HTMLButtonElement>(null)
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
      const adding = decision === 'consider' && !basket.has(card.id)
      if (adding && basket.isFull) {
        onOpenBasket(card)
        return
      }
      if (adding) basket.add(card)
      setShowHint(false)
      markSwipeHintSeen()
      setExit(reduceMotion ? null : exitFor(decision, cardArea.current, basketButton.current))
      setIndex((i) => i + 1)
      const callbacks = {
        onSuccess: (room: Room) => {
          if (room.status !== 'OPEN') {
            onFinished(room)
          }
        },
        onError: (e: Error) => {
          if (adding) basket.remove(card.id)
          setExit(null)
          setIndex(deck.indexOf(card))
          setError({
            message: errorMessage(e),
            sessionOver: isSessionOver(e),
          })
        },
      }
      if (decision === 'choose') {
        pickMutation.mutate({ code, memberToken, dishId: card.id }, callbacks)
      } else {
        swipeMutation.mutate({ code, memberToken, dishId: card.id, liked: decision === 'consider' }, callbacks)
      }
    },
    [card, pending, error, swipeMutation, pickMutation, code, memberToken, deck, onFinished, basket, onOpenBasket, reduceMotion],
  )

  const locked = pending || Boolean(error?.sessionOver)

  /** What a gesture, button or key asks for. */
  const act = useCallback(
    (direction: SwipeDirection) => {
      if (!card || locked || confirming || paused) return
      if (direction === 'right') setConfirming(true)
      else decide(direction === 'up' ? 'consider' : 'pass')
    },
    [card, locked, confirming, paused, decide],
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
      {/* Above the cards, so a considered card disappears into the basket. */}
      <div className="relative z-10 grid w-full grid-cols-[1fr_auto_1fr] items-center">
        <p className="col-start-2 text-sm text-gray-500" aria-live="polite">
          {Math.min(index + 1, deck.length)} / {deck.length}
        </p>
        <div className="justify-self-end">
          <BasketButton limited={basket.limited} ref={basketButton} count={basket.dishes.length} onClick={() => onOpenBasket()} />
        </div>
      </div>

      <div ref={cardArea} className="relative isolate h-[min(62svh,30rem)] w-full">
        {next && (
          <div className="absolute inset-0 scale-95 opacity-60" aria-hidden="true">
            <DishCard dish={next} />
          </div>
        )}
        <AnimatePresence custom={exit}>
          {card && (
            <DraggableCard
              key={card.id}
              dish={card}
              layer={deck.length - index}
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

/** Passed and chosen cards leave sideways; a considered one shrinks into the basket button. */
function exitFor(decision: Decision, card: HTMLElement | null, basket: HTMLElement | null): Exit {
  if (decision !== 'consider') return { x: decision === 'pass' ? -600 : 600 }
  if (!card || !basket) return null
  const from = card.getBoundingClientRect()
  const to = basket.getBoundingClientRect()
  return {
    x: to.left + to.width / 2 - (from.left + from.width / 2),
    y: to.top + to.height / 2 - (from.top + from.height / 2),
    scale: 0.05,
    opacity: 0.6,
  }
}

const exitVariants = {
  exit: (exit: Exit) => ({ ...(exit ?? { opacity: 0 }), transition: { duration: exit?.scale ? 0.35 : 0.25 } }),
}

function DraggableCard({
  dish,
  layer,
  disabled,
  onSwipe,
}: {
  dish: Dish
  /** Earlier cards lie on top, so a leaving card stays visible over the next one. */
  layer: number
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
      style={{ x, y, rotate, zIndex: layer }}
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
