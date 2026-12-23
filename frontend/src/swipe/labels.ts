import type { Dish, Region } from '../api/types'

export const REGION_LABELS: Record<Region, string> = {
  NORTH: 'Miền Bắc',
  CENTRAL: 'Miền Trung',
  SOUTH: 'Miền Nam',
  NATIONWIDE: 'Khắp nơi',
}

export const PRICE_LABELS: Record<Dish['priceLevel'], string> = {
  1: 'Giá rẻ',
  2: 'Giá vừa',
  3: 'Giá cao',
}
