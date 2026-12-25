import { useState } from 'react'
import { errorMessage } from '../api/messages'
import { useMatchingDishes, useTags } from '../api/queries'
import type { Region, RoomFilters, TagType } from '../api/types'
import type { StoredSession } from '../session/storage'
import { useStartSolo } from '../session/useStartSolo'
import { REGION_LABELS } from '../swipe/labels'
import { Chip } from './Chip'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'
import { NO_FILTERS, toggle } from './filters'

const GROUP_LABELS: Record<TagType, string> = {
  MEAL: 'Bữa nào?',
  TASTE: 'Vị gì?',
  STYLE: 'Kiểu món',
}

const REGIONS: Region[] = ['NORTH', 'CENTRAL', 'SOUTH', 'NATIONWIDE']

/**
 * Choose tags and regions, see how many dishes match, then start a solo session.
 * Nothing chosen means every dish (ADR 005).
 */
export function FilterScreen({
  initialFilters = NO_FILTERS,
  onStarted,
}: {
  initialFilters?: RoomFilters
  onStarted: (session: StoredSession) => void
}) {
  const [filters, setFilters] = useState<RoomFilters>(initialFilters)
  const tags = useTags()
  const matching = useMatchingDishes(filters)
  const startSolo = useStartSolo(onStarted)

  const count = matching.data?.length
  const nothingMatches = count === 0
  const anySelected = filters.tags.length > 0 || filters.regions.length > 0

  if (tags.isPending) {
    return <LoadingState label="Đang tải bộ lọc…" />
  }
  if (tags.isError) {
    return <ErrorState error={tags.error} onRetry={() => tags.refetch()} />
  }

  return (
    <div className="flex w-full flex-col gap-5">
      <header className="text-center">
        <h1 className="text-2xl font-semibold">Hôm nay ăn gì?</h1>
        <p className="text-sm text-gray-500">Chọn vài gợi ý, hoặc bỏ trống để quẹt tất cả các món.</p>
      </header>

      {tags.data.map((group) => (
        <fieldset key={group.type} className="flex flex-col gap-2">
          <legend className="mb-2 font-medium">{GROUP_LABELS[group.type]}</legend>
          <div className="flex flex-wrap gap-2">
            {group.tags.map((tag) => (
              <Chip
                key={tag.id}
                label={tag.name}
                selected={filters.tags.includes(tag.id)}
                onToggle={() => setFilters((f) => ({ ...f, tags: toggle(f.tags, tag.id) }))}
              />
            ))}
          </div>
        </fieldset>
      ))}

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Vùng miền</legend>
        <div className="flex flex-wrap gap-2">
          {REGIONS.map((region) => (
            <Chip
              key={region}
              label={REGION_LABELS[region]}
              selected={filters.regions.includes(region)}
              onToggle={() => setFilters((f) => ({ ...f, regions: toggle(f.regions, region) }))}
            />
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        {matching.isError && count === undefined ? (
          <p className="text-center text-sm text-gray-600">
            Không đếm được số món.{' '}
            <button type="button" onClick={() => matching.refetch()} className="min-h-11 px-1 underline">
              Thử lại
            </button>
          </p>
        ) : (
          <p className="text-center text-sm text-gray-600" aria-live="polite">
            {count === undefined
              ? ' '
              : nothingMatches
                ? 'Không có món nào hợp với lựa chọn này. Bỏ bớt vài lựa chọn nhé.'
                : `${count} món phù hợp`}
          </p>
        )}
        <button
          type="button"
          disabled={startSolo.isPending || nothingMatches}
          onClick={() => startSolo.start(filters)}
          className="min-h-12 rounded-xl bg-gray-900 text-lg font-medium text-white disabled:opacity-40"
        >
          {startSolo.isPending ? 'Đang chuẩn bị…' : 'Bắt đầu quẹt'}
        </button>
        {anySelected && (
          <button
            type="button"
            onClick={() => setFilters(NO_FILTERS)}
            className="min-h-11 text-sm text-gray-600 underline"
          >
            Bỏ chọn tất cả
          </button>
        )}
        {startSolo.error && (
          <p role="alert" className="text-center text-sm text-red-700">
            {errorMessage(startSolo.error)}
          </p>
        )}
      </div>
    </div>
  )
}
