import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PHOTO_CREDIT, dish } from '../test/fixtures'
import { DishCard } from './DishCard'

describe('DishCard', () => {
  const bunBo = dish(9, 'Bún bò Huế', {
    region: 'CENTRAL',
    priceLevel: 2,
    tags: [
      { id: 1, name: 'Bữa sáng', type: 'MEAL' },
      { id: 5, name: 'Cay', type: 'TASTE' },
    ],
  })

  it('shows the name, region, price, tags and description in Vietnamese', () => {
    render(<DishCard dish={bunBo} />)

    expect(screen.getByRole('heading', { name: 'Bún bò Huế' })).toBeInTheDocument()
    expect(screen.getByText('Miền Trung · Giá vừa')).toBeInTheDocument()
    expect(screen.getByText('Bữa sáng')).toBeInTheDocument()
    expect(screen.getByText('Cay')).toBeInTheDocument()
    expect(screen.getByText('Mô tả Bún bò Huế')).toBeInTheDocument()
  })

  it('falls back to a plain block when the image is missing', () => {
    render(<DishCard dish={bunBo} />)

    fireEvent.error(screen.getByRole('img', { name: 'Bún bò Huế' }))

    expect(screen.queryByRole('img')).not.toBeInTheDocument()
    expect(screen.getByText('Chưa có ảnh')).toBeInTheDocument()
  })

  it('credits the photo in the corner of the image', () => {
    render(<DishCard dish={{ ...bunBo, imageCredit: PHOTO_CREDIT }} />)

    expect(screen.getByText('Ảnh: Beelerb · CC BY-SA 4.0')).toBeInTheDocument()
  })

  it('shows no credit for a placeholder or a missing image', () => {
    const { unmount } = render(<DishCard dish={bunBo} />)
    expect(screen.queryByText(/^Ảnh:/)).not.toBeInTheDocument()
    unmount()

    render(<DishCard dish={{ ...bunBo, imageCredit: PHOTO_CREDIT }} />)
    fireEvent.error(screen.getByRole('img', { name: 'Bún bò Huế' }))
    expect(screen.queryByText(/^Ảnh:/)).not.toBeInTheDocument()
  })
})
