import { useState } from 'react'
import type { Dish } from '../api/types'
import { creditLine } from '../credits/creditLine'
import { PRICE_LABELS, REGION_LABELS } from './labels'

/**
 * One dish card. Dishes without a real photo still point at a placeholder file that does not
 * exist, so a missing image falls back to a plain block (ADR 003). A real photo carries its
 * author and licence; the links are on the "Nguồn ảnh" screen, not on the draggable card (ADR 011).
 * The text keeps its natural height (description up to 3 lines) and the photo takes the rest, so
 * nothing is cut mid-line on a short phone screen.
 */
export function DishCard({ dish }: { dish: Dish }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md">
      <div className="relative min-h-[40%] flex-1 bg-gray-100">
        {imageFailed ? (
          <div className="flex h-full items-center justify-center text-sm text-gray-400">Chưa có ảnh</div>
        ) : (
          <img
            src={dish.imageUrl}
            alt={dish.name}
            draggable={false}
            onError={() => setImageFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
        {!imageFailed && dish.imageCredit && (
          <p className="absolute right-0 bottom-0 max-w-full truncate rounded-tl-md bg-black/55 px-2 py-0.5 text-[11px] text-white">
            {creditLine(dish.imageCredit)}
          </p>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-2 p-4 text-left">
        <h2 className="text-2xl font-semibold">{dish.name}</h2>
        <p className="text-sm text-gray-500">
          {REGION_LABELS[dish.region]} · {PRICE_LABELS[dish.priceLevel]}
        </p>
        {dish.tags.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Thẻ">
            {dish.tags.map((tag) => (
              <li key={tag.id} className="rounded-full bg-gray-100 px-2.5 py-0.5 text-sm text-gray-700">
                {tag.name}
              </li>
            ))}
          </ul>
        )}
        {dish.description && <p className="line-clamp-3 text-sm text-gray-700">{dish.description}</p>}
      </div>
    </article>
  )
}
