import { useState } from 'react'
import { errorMessage } from '../api/messages'
import type { Dish } from '../api/types'
import { PRICE_LABELS, REGION_LABELS } from '../swipe/labels'
import { Modal } from '../ui/Modal'
import { BASKET_LIMIT, type PreviousBasket } from './basketState'
import { PreviousBaskets } from './PreviousBaskets'
import { WheelDialog } from './WheelDialog'

interface BasketDialogProps {
  dishes: Dish[]
  previous: PreviousBasket[]
  /** A dish that did not fit: explains why the basket opened. */
  waiting: Dish | null
  limited: boolean
  isChoosing: boolean
  error: Error | null
  onRemove: (dishId: number) => void
  onChoose: (dish: Dish) => void
  onRestore: (index: number) => void
  onLimitedChange: (limited: boolean) => void
  onClose: () => void
}

/** The dishes under consideration: remove some, choose one as the Match, let the
 * wheel suggest one, or bring back an earlier basket (ADR 014). */
export function BasketDialog({
  dishes,
  previous,
  waiting,
  limited,
  isChoosing,
  error,
  onRemove,
  onChoose,
  onRestore,
  onLimitedChange,
  onClose,
}: BasketDialogProps) {
  const [wheelOpen, setWheelOpen] = useState(false)

  if (wheelOpen) {
    return (
      <WheelDialog
        dishes={dishes}
        isChoosing={isChoosing}
        error={error}
        onChoose={onChoose}
        onBack={() => setWheelOpen(false)}
      />
    )
  }

  return (
    <Modal title="Đang xem xét" onClose={onClose}>
      {waiting && (
        <p role="status" className="rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-900">
          Giỏ đã đủ {BASKET_LIMIT} món. Bỏ bớt món hoặc tắt giới hạn rồi thêm {waiting.name} nhé.
        </p>
      )}
      <label className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm">
        Giới hạn {BASKET_LIMIT} món
        <input
          type="checkbox"
          role="switch"
          checked={limited}
          onChange={(event) => onLimitedChange(event.target.checked)}
          className="peer sr-only"
        />
        <span
          aria-hidden="true"
          className="relative h-7 w-12 shrink-0 rounded-full bg-gray-300 transition-colors after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-gray-900 peer-checked:after:translate-x-5 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2"
        />
      </label>
      {dishes.length === 0 ? (
        <p className="py-4 text-center text-gray-500">Chưa có món nào. Vuốt lên để thêm món vào đây.</p>
      ) : (
        <ul className="flex flex-col divide-y divide-gray-200">
          {dishes.map((dish) => (
            <li key={dish.id} className="flex items-center gap-2 py-2">
              <Thumbnail dish={dish} />
              <div className="min-w-0 flex-1">
                <p className="font-medium">{dish.name}</p>
                <p className="text-xs text-gray-500">
                  {REGION_LABELS[dish.region]} · {PRICE_LABELS[dish.priceLevel]}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Chốt ${dish.name}`}
                disabled={isChoosing}
                onClick={() => onChoose(dish)}
                className="min-h-11 rounded-xl bg-gray-900 px-3 font-medium text-white disabled:opacity-40"
              >
                Chốt
              </button>
              <button
                type="button"
                aria-label={`Bỏ ${dish.name}`}
                disabled={isChoosing}
                onClick={() => onRemove(dish.id)}
                className="min-h-11 min-w-11 text-gray-500 disabled:opacity-40"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      )}
      {dishes.length >= 2 && (
        <button
          type="button"
          disabled={isChoosing}
          onClick={() => setWheelOpen(true)}
          className="min-h-12 rounded-xl border border-gray-900 text-lg font-medium disabled:opacity-40"
        >
          Quay chọn giúp tôi
        </button>
      )}
      {previous.length > 0 && <PreviousBaskets baskets={previous} disabled={isChoosing} onRestore={onRestore} />}
      {error && (
        <p role="alert" className="text-center text-sm text-red-700">
          {errorMessage(error)}
        </p>
      )}
      <button type="button" onClick={onClose} className="min-h-12 rounded-xl border border-gray-300 text-lg">
        Đóng
      </button>
    </Modal>
  )
}

function Thumbnail({ dish }: { dish: Dish }) {
  const [failed, setFailed] = useState(false)
  if (failed) return <div className="size-12 shrink-0 rounded-lg bg-gray-100" />
  return (
    <img
      src={dish.imageUrl}
      alt=""
      onError={() => setFailed(true)}
      className="size-12 shrink-0 rounded-lg bg-gray-100 object-cover"
    />
  )
}
