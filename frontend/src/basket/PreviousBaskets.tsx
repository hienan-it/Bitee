import type { PreviousBasket } from './basketState'
import { dayLabel } from './day'

interface PreviousBasketsProps {
  baskets: PreviousBasket[]
  disabled: boolean
  onRestore: (index: number) => void
}

/** The last baskets, folded by default; restoring one swaps it with the current basket. */
export function PreviousBaskets({ baskets, disabled, onRestore }: PreviousBasketsProps) {
  return (
    <details className="rounded-xl border border-gray-200 px-3">
      <summary className="min-h-11 cursor-pointer py-2.5 text-sm font-medium">Giỏ trước đó ({baskets.length})</summary>
      <ul className="flex flex-col divide-y divide-gray-200 border-t border-gray-200">
        {baskets.map((basket, index) => (
          <li key={index} className="flex items-center gap-2 py-2">
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">{dayLabel(basket.day)}</p>
              <p className="text-gray-700">{basket.dishes.map((d) => d.name).join(', ')}</p>
              {basket.chosen && <p className="text-xs text-gray-500">Đã chốt: {basket.chosen.name}</p>}
            </div>
            <button
              type="button"
              aria-label={`Khôi phục giỏ ${index + 1}: ${dayLabel(basket.day)}`}
              disabled={disabled}
              onClick={() => onRestore(index)}
              className="min-h-11 shrink-0 rounded-xl border border-gray-300 px-3 text-sm font-medium disabled:opacity-40"
            >
              Khôi phục
            </button>
          </li>
        ))}
      </ul>
    </details>
  )
}
