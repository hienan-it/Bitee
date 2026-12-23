import { useState } from 'react'
import type { Dish } from '../api/types'
import { PRICE_LABELS, REGION_LABELS } from './labels'

/**
 * One dish card. Images are placeholders until P2-1 and most do not exist yet, so a missing
 * image falls back to a plain block (ADR 003).
 */
export function DishCard({ dish }: { dish: Dish }) {
  const [imageFailed, setImageFailed] = useState(false)

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-md">
      <div className="relative h-1/2 shrink-0 bg-gray-100">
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
      </div>
      <div className="flex min-h-0 flex-1 flex-col gap-2 p-4 text-left">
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
        {dish.description && <p className="overflow-y-auto text-sm text-gray-700">{dish.description}</p>}
      </div>
    </article>
  )
}
