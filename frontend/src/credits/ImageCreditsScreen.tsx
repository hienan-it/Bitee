import { useMatchingDishes } from '../api/queries'
import { NO_FILTERS } from '../filters/filters'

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

      {dishes.isPending && <p className="text-sm text-gray-500">Đang tải…</p>}
      {dishes.isError && (
        <p role="alert" className="text-sm text-red-700">
          Không tải được danh sách ảnh. Thử lại sau nhé.
        </p>
      )}

      {credited.length > 0 && (
        <ul className="flex flex-col divide-y divide-gray-200">
          {credited.map(({ id, name, imageCredit: credit }) =>
            credit === null ? null : (
              <li key={id} className="flex flex-col gap-0.5 py-2 text-sm">
                <span className="font-medium">{name}</span>
                <span className="text-gray-600">
                  {credit.author ?? 'Không rõ tác giả'} ·{' '}
                  {credit.licenseUrl ? (
                    <a href={credit.licenseUrl} target="_blank" rel="noopener noreferrer" className="underline">
                      {credit.license}
                    </a>
                  ) : (
                    credit.license
                  )}{' '}
                  ·{' '}
                  <a href={credit.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline">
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
