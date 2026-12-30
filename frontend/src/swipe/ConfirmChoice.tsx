import { useEffect, useRef } from 'react'
import type { Dish } from '../api/types'

interface ConfirmChoiceProps {
  dish: Dish
  onChoose: () => void
  onConsider: () => void
  /** Closed without deciding: the card stays. */
  onClose: () => void
}

/** Asks before a dish becomes the Match, because choosing ends the session (ADR 014). */
export function ConfirmChoice({ dish, onChoose, onConsider, onClose }: ConfirmChoiceProps) {
  const ref = useRef<HTMLDialogElement>(null)

  // A modal <dialog> keeps the focus inside and closes on Escape by itself.
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-choice-title"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        // The dialog's content fills it, so a click on the element itself is on the backdrop.
        if (event.target === event.currentTarget) onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl bg-white p-0 shadow-xl backdrop:bg-black/50"
    >
      <div className="flex flex-col gap-3 p-5 text-center">
        <h2 id="confirm-choice-title" className="text-xl font-semibold">
          Chốt {dish.name}?
        </h2>
        <button type="button" onClick={onChoose} className="min-h-12 rounded-xl bg-gray-900 text-lg font-medium text-white">
          Chốt món này
        </button>
        <button type="button" onClick={onConsider} className="min-h-12 rounded-xl border border-gray-300 text-lg">
          Để xem xét
        </button>
        <button type="button" onClick={onClose} className="min-h-11 text-gray-500">
          Quay lại
        </button>
      </div>
    </dialog>
  )
}
