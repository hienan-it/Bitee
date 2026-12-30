import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK } from '../test/fixtures'
import { BasketDialog } from './BasketDialog'

function renderDialog(overrides: Partial<Parameters<typeof BasketDialog>[0]> = {}) {
  const props = {
    dishes: DECK,
    previous: [],
    waiting: null,
    isChoosing: false,
    error: null,
    onRemove: vi.fn(),
    onChoose: vi.fn(),
    onRestore: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  }
  render(<BasketDialog {...props} />)
  return props
}

describe('BasketDialog', () => {
  it('lists the dishes, and removes or chooses one', () => {
    const { onRemove, onChoose } = renderDialog()
    expect(screen.getAllByRole('listitem')).toHaveLength(3)

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ Bún chả' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt Phở bò' }))

    expect(onRemove).toHaveBeenCalledWith(12)
    expect(onChoose).toHaveBeenCalledWith(DECK[0])
  })

  it('names the dish that did not fit', () => {
    renderDialog({ waiting: DECK[2] })
    expect(screen.getByRole('status')).toHaveTextContent('Bỏ bớt một món rồi thêm Bánh cuốn nhé.')
  })

  it('shows earlier baskets with the chosen dish, and restores one', () => {
    const { onRestore } = renderDialog({
      previous: [
        { day: '2020-01-31', dishes: [DECK[0], DECK[1]], chosen: DECK[1] },
        { day: '2020-01-30', dishes: [DECK[2]], chosen: null },
      ],
    })

    expect(screen.getByText('Phở bò, Bún chả')).toBeInTheDocument()
    expect(screen.getByText('Đã chốt: Bún chả')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Khôi phục giỏ 2: 30/01' }))
    expect(onRestore).toHaveBeenCalledWith(1)
  })

  it('explains how to fill an empty basket', () => {
    renderDialog({ dishes: [] })
    expect(screen.getByText(/Chưa có món nào/)).toBeInTheDocument()
  })
})
