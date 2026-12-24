import type { ImageCredit } from '../api/types'

/** "Ảnh: author · licence", short enough for the corner of a card. */
export function creditLine(credit: ImageCredit): string {
  return `Ảnh: ${credit.author ?? 'không rõ tác giả'} · ${credit.license}`
}
