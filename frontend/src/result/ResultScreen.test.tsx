import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK, room } from '../test/fixtures'
import { fakeApi } from '../test/fakeApi'
import { renderWithClient } from '../test/render'
import { ResultScreen } from './ResultScreen'

const filters = { tags: [5], regions: ['SOUTH' as const] }

function renderResult(r = room(), basketCount = 0) {
  const onOpenBasket = vi.fn()
  const onStarted = vi.fn()
  const onChangeFilters = vi.fn()
  renderWithClient(
    <ResultScreen
      room={r}
      basketCount={basketCount}
      onOpenBasket={onOpenBasket}
      onStarted={onStarted}
      onChangeFilters={onChangeFilters}
    />,
  )
  return { onOpenBasket, onStarted, onChangeFilters }
}

describe('ResultScreen', () => {
  it('shows the matched dish', () => {
    renderResult(room({ status: 'MATCHED', matchedDish: DECK[1] }))

    expect(screen.getByRole('heading', { name: 'Chốt món!' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Bún chả' })).toBeInTheDocument()
  })

  it('opens a Google Maps search for the matched dish, without a location', () => {
    renderResult(room({ status: 'MATCHED', matchedDish: DECK[1] }))

    const link = screen.getByRole('link', { name: 'Tìm quán gần đây' })
    const url = new URL(link.getAttribute('href')!)
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/search/')
    expect(Object.fromEntries(url.searchParams)).toEqual({ api: '1', query: 'quán Bún chả' })
    expect(link).toHaveAttribute('target', '_blank')
    expect(link).toHaveAttribute('rel', 'noopener noreferrer')
  })

  it('offers no Maps search without a Match', () => {
    renderResult(room({ status: 'EXHAUSTED' }))
    expect(screen.queryByRole('link', { name: 'Tìm quán gần đây' })).not.toBeInTheDocument()
  })

  it('ranks the top 3 when a group ran out of cards', () => {
    renderResult(
      room({
        status: 'EXHAUSTED',
        members: [1, 2, 3].map((id) => ({ id, displayName: `M${id}`, swipedCount: 3, finished: true })),
        top3: [
          { dish: DECK[2], likes: 3 },
          { dish: DECK[0], likes: 2 },
        ],
      }),
    )

    expect(screen.getByRole('heading', { name: 'Hết món rồi!' })).toBeInTheDocument()
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('1Bánh cuốn3 lượt thích')
    expect(items[1]).toHaveTextContent('2Phở bò2 lượt thích')
  })

  it('says nothing was chosen when the deck ran out with an empty basket', () => {
    renderResult(room({ status: 'EXHAUSTED' }))

    expect(screen.getByRole('heading', { name: 'Hết món rồi mà bạn chưa chốt món nào.' })).toBeInTheDocument()
  })

  it('offers the basket when the deck ran out with dishes in it', () => {
    const { onOpenBasket } = renderResult(room({ status: 'EXHAUSTED', top3: [{ dish: DECK[0], likes: 1 }] }), 1)

    expect(screen.getByText(/Bạn còn 1 món đang xem xét/)).toBeInTheDocument()
    expect(screen.queryByText(/lượt thích/)).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Xem giỏ và chốt' }))
    expect(onOpenBasket).toHaveBeenCalled()
  })

  it('plays again with the same filters', async () => {
    const calls = fakeApi({
      'POST /rooms': () => ({
        status: 201,
        body: { code: 'NEW234', memberId: 8, memberToken: 'token-2', room: room({ code: 'NEW234' }) },
      }),
    })
    const { onStarted } = renderResult(room({ status: 'EXHAUSTED', filters }))

    fireEvent.click(screen.getByRole('button', { name: 'Chơi lại' }))

    await waitFor(() =>
      expect(onStarted).toHaveBeenCalledWith({ code: 'NEW234', memberId: 8, memberToken: 'token-2' }),
    )
    expect(calls[0].body).toEqual({ solo: true, filters })
  })

  it('goes back to the filters it used', () => {
    const { onChangeFilters } = renderResult(room({ status: 'MATCHED', matchedDish: DECK[0], filters }))

    fireEvent.click(screen.getByRole('button', { name: 'Đổi bộ lọc' }))

    expect(onChangeFilters).toHaveBeenCalledWith(filters)
  })
})
