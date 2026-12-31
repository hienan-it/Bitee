import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK } from '../test/fixtures'
import { BasketDialog } from './BasketDialog'

function renderDialog(overrides: Partial<Parameters<typeof BasketDialog>[0]> = {}) {
  const props = {
    dishes: DECK,
    previous: [],
    waiting: null,
    limited: true,
    isChoosing: false,
    error: null,
    onRemove: vi.fn(),
    onChoose: vi.fn(),
    onRestore: vi.fn(),
    onLimitedChange: vi.fn(),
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
    expect(screen.getByRole('status')).toHaveTextContent('Giỏ đã đủ 10 món. Bỏ bớt món hoặc tắt giới hạn rồi thêm Bánh cuốn nhé.')
  })

  it('turns the limit off', () => {
    const { onLimitedChange } = renderDialog()
    const limit = screen.getByRole('switch', { name: 'Giới hạn 10 món' })
    expect(limit).toBeChecked()
    fireEvent.click(limit)
    expect(onLimitedChange).toHaveBeenCalledWith(false)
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

  it('suggests a dish with the wheel, which can then be chosen or spun again', async () => {
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const { onChoose } = renderDialog()

    fireEvent.click(screen.getByRole('button', { name: 'Quay chọn giúp tôi' }))
    expect(screen.queryByRole('button', { name: 'Chốt món này' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Quay' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Vòng quay chọn Bún chả'))
    expect(onChoose).not.toHaveBeenCalled()

    random.mockReturnValue(0.9)
    fireEvent.click(screen.getByRole('button', { name: 'Quay lần nữa' }))
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Vòng quay chọn Bánh cuốn'))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt món này' }))
    expect(onChoose).toHaveBeenCalledWith(DECK[2])
  })

  it('goes back from the wheel to the basket', () => {
    renderDialog()
    fireEvent.click(screen.getByRole('button', { name: 'Quay chọn giúp tôi' }))
    fireEvent.click(screen.getByRole('button', { name: 'Về giỏ' }))
    expect(screen.getAllByRole('listitem')).toHaveLength(3)
  })

  it('offers no wheel for a single dish', () => {
    renderDialog({ dishes: [DECK[0]] })
    expect(screen.queryByRole('button', { name: 'Quay chọn giúp tôi' })).not.toBeInTheDocument()
  })

  it('explains how to fill an empty basket', () => {
    renderDialog({ dishes: [] })
    expect(screen.getByText(/Chưa có món nào/)).toBeInTheDocument()
  })
})
