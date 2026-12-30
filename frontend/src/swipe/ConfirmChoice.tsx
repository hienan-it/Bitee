import type { Dish } from '../api/types'
import { Modal } from '../ui/Modal'

interface ConfirmChoiceProps {
  dish: Dish
  onChoose: () => void
  onConsider: () => void
  /** Closed without deciding: the card stays. */
  onClose: () => void
}

/** Asks before a dish becomes the Match, because choosing ends the session (ADR 014). */
export function ConfirmChoice({ dish, onChoose, onConsider, onClose }: ConfirmChoiceProps) {
  return (
    <Modal title={`Chốt ${dish.name}?`} onClose={onClose}>
      <button type="button" onClick={onChoose} className="min-h-12 rounded-xl bg-gray-900 text-lg font-medium text-white">
        Chốt món này
      </button>
      <button type="button" onClick={onConsider} className="min-h-12 rounded-xl border border-gray-300 text-lg">
        Để xem xét
      </button>
      <button type="button" onClick={onClose} className="min-h-11 text-gray-500">
        Quay lại
      </button>
    </Modal>
  )
}
