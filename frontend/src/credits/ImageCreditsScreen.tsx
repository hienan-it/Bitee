import { useMatchingDishes } from '../api/queries'
import { NO_FILTERS } from '../filters/filters'
import { ErrorState } from '../ui/ErrorState'
import { LoadingState } from '../ui/LoadingState'

/** Links are 44 px tall so they are easy to tap (ROADMAP P2-2). */
const LINK = 'inline-flex min-h-11 items-center underline'

/**
 * Attribution for every dish photo (ADR 011): author, licence with a link to its text, and the
 * page the file was taken from. Files are only resized and converted to WebP.
 */
export function ImageCreditsScreen({ onBack }: { onBack: () => void }) {
  const dishes = useMatchingDishes(NO_FILTERS)
  const credited = (dishes.data ?? []).filter((dish) => dish.imageCredit !== null)

  return (
    <div className="flex w-full flex-col gap-4 text-left">
      <h1 className="text-2xl font-semibold">Nguồn ảnh</h1>
      <p className="text-sm text-gray-600">
        Ảnh món ăn lấy từ Wikimedia Commons theo giấy phép ghi bên dưới. Ảnh chỉ được thu nhỏ và đổi
        định dạng, không chỉnh sửa nội dung.
      </p>

      {dishes.isPending && <LoadingState label="Đang tải danh sách ảnh…" />}
      {dishes.isError && <ErrorState error={dishes.error} onRetry={() => dishes.refetch()} />}
      {dishes.isSuccess && credited.length === 0 && <p className="text-sm text-gray-500">Chưa có ảnh nào.</p>}

      {credited.length > 0 && (
        <ul className="flex flex-col divide-y divide-gray-200">
          {credited.map(({ id, name, imageCredit: credit }) =>
            credit === null ? null : (
              <li key={id} className="flex flex-col pt-2 text-sm">
                <span className="font-medium">{name}</span>
                <span className="text-gray-600">{credit.author ?? 'Không rõ tác giả'}</span>
                <span className="flex flex-wrap gap-x-4">
                  {credit.licenseUrl ? (
                    <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                      {credit.license}
                    </a>
                  ) : (
                    <span className="inline-flex min-h-11 items-center text-gray-600">{credit.license}</span>
                  )}
                  <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className={LINK}>
                    Nguồn
                  </a>
                </span>
              </li>
            ),
          )}
        </ul>
      )}

      <button type="button" onClick={onBack} className="min-h-11 rounded-xl border border-gray-300 text-base">
        Quay lại
      </button>
    </div>
  )
}
