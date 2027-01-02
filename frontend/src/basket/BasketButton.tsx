import { motion, useReducedMotion } from 'motion/react'
import type { Ref } from 'react'
import { BASKET_LIMIT } from './basketState'

interface BasketButtonProps {
  count: number
  /** Shows "3/10" instead of "3". */
  limited: boolean
  onClick: () => void
  /** The element considered cards fly into. */
  ref?: Ref<HTMLButtonElement>
}

/** Opens the basket; bumps when the count changes. Plain icon until the Figma design. */
export function BasketButton({ count, limited, onClick, ref }: BasketButtonProps) {
  const reduceMotion = useReducedMotion()
  return (
    <button
      ref={ref}
      type="button"
      onClick={onClick}
      aria-label={limited ? `Giỏ xem xét: ${count} trên ${BASKET_LIMIT} món` : `Giỏ xem xét: ${count} món`}
      className="flex min-h-11 items-center gap-1.5 rounded-xl border border-gray-300 bg-white px-3 text-sm font-medium"
    >
      <motion.svg
        key={count}
        initial={false}
        animate={reduceMotion || count === 0 ? {} : { scale: [1, 1.3, 1] }}
        transition={{ duration: 0.3, delay: 0.25 }}
        viewBox="0 0 24 24"
        className="size-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 10h18l-2 10H5L3 10Z" />
        <path d="M7 10a5 5 0 0 1 10 0" />
        <path d="M9.5 13.5v3M14.5 13.5v3" />
      </motion.svg>
      {limited ? `${count}/${BASKET_LIMIT}` : count}
    </button>
  )
}
