import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { useBasket } from '../basket/useBasket'
import { loadBasket } from '../basket/storage'
import { DECK, dish, room, storeBasket } from '../test/fixtures'
import { apiError, fakeApi } from '../test/fakeApi'
import { renderWithClient } from '../test/render'
import { SwipeDeck } from './SwipeDeck'

const FULL = Array.from({ length: 10 }, (_, i) => i + 1).map((id) => dish(id, `Món ${id}`))
const inBasket = () => loadBasket().dishes.map((d) => d.id)

function renderDeck(startIndex = 0, { paused = false } = {}) {
  const onOpenBasket = vi.fn()
  const onFinished = vi.fn()
  const onRestart = vi.fn()
  function Deck() {
    return (
      <SwipeDeck
        basket={useBasket()}
        paused={paused}
        onOpenBasket={onOpenBasket}
        code="ABC234"
        memberToken="token-1"
        deck={DECK}
        startIndex={startIndex}
        onFinished={onFinished}
        onRestart={onRestart}
      />
    )
  }
  renderWithClient(<Deck />)
  return { onFinished, onRestart, onOpenBasket }
}

const topCard = () => screen.getAllByRole('heading', { level: 2 }).at(-1)?.textContent

describe('SwipeDeck', () => {
  it('skips with the button, sends the swipe with the member token and moves to the next card', async () => {
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    renderDeck()
    expect(screen.getByText('1 / 3')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))

    await waitFor(() => expect(screen.getByText('2 / 3')).toBeInTheDocument())
    expect(topCard()).toBe('Bún chả')
    expect(calls).toHaveLength(1)
    expect(calls[0].headers).toMatchObject({ 'X-Member-Token': 'token-1' })
    expect(calls[0].body).toEqual({ dishId: 11, liked: false })
  })

  it('considers a dish: records a like and moves to the next card', async () => {
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    const { onFinished } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Xem xét' }))

    await waitFor(() => expect(topCard()).toBe('Bún chả'))
    expect(calls).toHaveLength(1)
    expect(calls[0].body).toEqual({ dishId: 11, liked: true })
    expect(onFinished).not.toHaveBeenCalled()
    expect(inBasket()).toEqual([11])
  })

  it('takes the dish back out of the basket when considering it fails', async () => {
    fakeApi({ 'POST /rooms/ABC234/swipes': () => 'network-error' })
    renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Xem xét' }))

    await screen.findByRole('alert')
    expect(topCard()).toBe('Phở bò')
    expect(inBasket()).toEqual([])
  })

  it('keeps the card and opens the basket when it is full', () => {
    storeBasket(FULL)
    const calls = fakeApi({})
    const { onOpenBasket } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Xem xét' }))

    expect(onOpenBasket).toHaveBeenCalledWith(DECK[0])
    expect(topCard()).toBe('Phở bò')
    expect(calls).toHaveLength(0)
  })

  it('adds beyond 10 dishes when the limit is off', async () => {
    storeBasket(FULL, { limited: false })
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    const { onOpenBasket } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Xem xét' }))

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(onOpenBasket).not.toHaveBeenCalled()
    expect(inBasket()).toHaveLength(11)
  })

  it('does not add a dish twice, even to a full basket', async () => {
    storeBasket([DECK[0], ...FULL.slice(1)])
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    const { onOpenBasket } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Xem xét' }))

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(onOpenBasket).not.toHaveBeenCalled()
    expect(inBasket()).toEqual([11, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  })

  it('ignores the keys while the basket is open', () => {
    const calls = fakeApi({})
    renderDeck(0, { paused: true })

    fireEvent.keyDown(window, { key: 'ArrowUp' })

    expect(calls).toHaveLength(0)
    expect(topCard()).toBe('Phở bò')
  })

  it('chooses a dish only after confirmation', async () => {
    const matched = room({ status: 'MATCHED', matchedDish: DECK[0] })
    const calls = fakeApi({ 'POST /rooms/ABC234/pick': () => ({ body: matched }) })
    const { onFinished } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Chốt' }))
    expect(screen.getByRole('dialog', { name: 'Chốt Phở bò?' })).toBeInTheDocument()
    expect(calls).toHaveLength(0)
    fireEvent.click(screen.getByRole('button', { name: 'Chốt món này' }))

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(matched))
    expect(calls).toHaveLength(1)
    expect(calls[0].body).toEqual({ dishId: 11 })
  })

  it('can consider the dish instead from the confirmation', async () => {
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Chốt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Để xem xét' }))

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].body).toEqual({ dishId: 11, liked: true })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps the card when the confirmation is closed, and ignores the arrow keys meanwhile', () => {
    const calls = fakeApi({})
    renderDeck()

    fireEvent.keyDown(window, { key: 'ArrowRight' })
    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(topCard()).toBe('Phở bò')
    expect(calls).toHaveLength(0)
  })

  it('explains the gestures until the first decision on this device', async () => {
    fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    renderDeck()
    expect(screen.getByText(/Vuốt trái để bỏ qua/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))
    await waitFor(() => expect(screen.queryByText(/Vuốt trái để bỏ qua/)).not.toBeInTheDocument())
    cleanup()
    renderDeck()

    expect(screen.queryByText(/Vuốt trái để bỏ qua/)).not.toBeInTheDocument()
  })

  it('swipes with the arrow keys', async () => {
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    renderDeck()

    fireEvent.keyDown(window, { key: 'ArrowLeft' })
    await waitFor(() => expect(calls).toHaveLength(1))
    await waitFor(() => expect(screen.getByRole('button', { name: 'Xem xét' })).toBeEnabled())
    fireEvent.keyDown(window, { key: 'ArrowUp' })
    await waitFor(() => expect(calls).toHaveLength(2))

    expect(calls.map((c) => c.body)).toEqual([
      { dishId: 11, liked: false },
      { dishId: 12, liked: true },
    ])
  })

  it('resumes from the given card', () => {
    fakeApi({})
    renderDeck(2)

    expect(screen.getByText('3 / 3')).toBeInTheDocument()
    expect(topCard()).toBe('Bánh cuốn')
  })

  it('brings the card back and explains when the swipe fails', async () => {
    fakeApi({ 'POST /rooms/ABC234/swipes': () => 'network-error' })
    const { onFinished } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Bỏ qua' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
    expect(screen.getByText('1 / 3')).toBeInTheDocument()
    expect(topCard()).toBe('Phở bò')
    expect(screen.getByRole('button', { name: 'Bỏ qua' })).toBeEnabled()
    expect(onFinished).not.toHaveBeenCalled()
  })

  it('stops and offers a restart when the session is over on the server', async () => {
    fakeApi({ 'POST /rooms/ABC234/pick': () => apiError(409, 'ROOM_EXPIRED') })
    const { onRestart } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Chốt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt món này' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Phiên quẹt đã hết hạn.')
    expect(screen.getByRole('button', { name: 'Chốt' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu lại' }))
    expect(onRestart).toHaveBeenCalled()
  })
})
