import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { errorMessage } from '../api/messages'
import type { Dish } from '../api/types'
import { Modal } from '../ui/Modal'
import { LABEL_RADIUS, labelFit, pickSlice, rotationTo } from './wheelMath'

interface WheelDialogProps {
  /** At least 2. */
  dishes: Dish[]
  isChoosing: boolean
  error: Error | null
  onChoose: (dish: Dish) => void
  /** Back to the basket. */
  onBack: () => void
}

/**
 * Lets chance suggest one of the basket's dishes. The result is only a suggestion: it can be
 * chosen, spun again or ignored (ADR 014).
 */
export function WheelDialog({ dishes, isChoosing, error, onChoose, onBack }: WheelDialogProps) {
  const reduceMotion = useReducedMotion()
  const [rotation, setRotation] = useState(0)
  const [slice, setSlice] = useState<number | null>(null)
  const [spinning, setSpinning] = useState(false)
  const suggested = slice !== null && !spinning ? dishes[slice] : null

  function spin() {
    const next = pickSlice(dishes.length)
    setSlice(next)
    setRotation((current) => rotationTo(next, dishes.length, current))
    setSpinning(true)
  }

  return (
    <Modal title="Quay chọn món" onClose={onBack}>
      <div className="relative mx-auto w-full max-w-72">
        <div
          aria-hidden="true"
          className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 border-x-[10px] border-t-[18px] border-x-transparent border-t-red-600"
        />
        <motion.svg
          viewBox="-101 -101 202 202"
          initial={false}
          animate={{ rotate: rotation }}
          transition={{ duration: reduceMotion ? 0 : 3.5, ease: [0.15, 0.75, 0.2, 1] }}
          onAnimationComplete={() => setSpinning(false)}
          className="w-full"
          aria-hidden="true"
        >
          {dishes.map((dish, i) => (
            <Slice key={dish.id} name={dish.name} index={i} count={dishes.length} />
          ))}
        </motion.svg>
      </div>

      <p role="status" className="min-h-14 text-center text-lg">
        {suggested ? (
          <>
            Vòng quay chọn <strong className="block text-xl">{suggested.name}</strong>
          </>
        ) : spinning ? (
          'Đang quay…'
        ) : (
          'Để vòng quay chọn giúp bạn nhé.'
        )}
      </p>
      {error && (
        <p role="alert" className="text-center text-sm text-red-700">
          {errorMessage(error)}
        </p>
      )}

      {suggested && (
        <button type="button" disabled={isChoosing} onClick={() => onChoose(suggested)} className={PRIMARY}>
          Chốt món này
        </button>
      )}
      <button type="button" disabled={spinning || isChoosing} onClick={spin} className={suggested ? SECONDARY : PRIMARY}>
        {suggested ? 'Quay lần nữa' : 'Quay'}
      </button>
      <button type="button" onClick={onBack} className="min-h-11 text-gray-500">
        Về giỏ
      </button>
    </Modal>
  )
}

const PRIMARY = 'min-h-12 rounded-xl bg-gray-900 text-lg font-medium text-white disabled:opacity-40'
const SECONDARY = 'min-h-12 rounded-xl border border-gray-300 text-lg disabled:opacity-40'

// Plain tints that differ between neighbours; real colours come with the design.
const FILLS = ['fill-gray-100', 'fill-gray-300', 'fill-gray-200', 'fill-gray-400', 'fill-gray-300']

function fillOf(index: number, count: number): string {
  // The last slice also touches the first, so it must not start the cycle again.
  const wrapsToFirst = index === count - 1 && index % FILLS.length === 0
  return wrapsToFirst ? 'fill-gray-200' : FILLS[index % FILLS.length]
}

function Slice({ name, index, count }: { name: string; index: number; count: number }) {
  const angle = 360 / count
  const start = pointAt(index * angle)
  const end = pointAt((index + 1) * angle)
  const { fontSize, maxChars } = labelFit(count)
  return (
    <g>
      <path
        d={`M0 0 L${start} A100 100 0 0 1 ${end} Z`}
        className={`${fillOf(index, count)} stroke-white`}
        strokeWidth="1.5"
      />
      {/* Written along the middle of the slice, from the rim inwards. */}
      <text
        transform={`rotate(${(index + 0.5) * angle - 90})`}
        x={LABEL_RADIUS}
        textAnchor="end"
        dominantBaseline="middle"
        fontSize={fontSize}
        className="fill-gray-900 font-medium"
      >
        {name.length > maxChars ? `${name.slice(0, maxChars - 1)}…` : name}
      </text>
    </g>
  )
}

/** A point on the rim, clockwise from the top. */
function pointAt(degrees: number): string {
  const radians = (degrees * Math.PI) / 180
  return `${(100 * Math.sin(radians)).toFixed(3)} ${(-100 * Math.cos(radians)).toFixed(3)}`
}
