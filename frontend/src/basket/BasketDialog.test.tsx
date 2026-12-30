import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK } from '../test/fixtures'
import { BasketDialog } from './BasketDialog'
import { loadBasket } from './storage'

function renderDialog(overrides: Partial<Parameters<typeof BasketDialog>[0]> = {}) {
  const props = {
    dishes: DECK,
    waiting: null,
    isChoosing: false,
    error: null,
    onRemove: vi.fn(),
    onChoose: vi.fn(),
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

  it('explains how to fill an empty basket', () => {
    renderDialog({ dishes: [] })
    expect(screen.getByText(/Chưa có món nào/)).toBeInTheDocument()
  })
})

describe('loadBasket', () => {
  it('ignores corrupt or foreign data', () => {
    localStorage.setItem('bitee.basket', '{oops')
    expect(loadBasket()).toEqual([])
    localStorage.setItem('bitee.basket', JSON.stringify([null, { id: 'x' }, DECK[0]]))
    expect(loadBasket()).toEqual([DECK[0]])
  })
})
