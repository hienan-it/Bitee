import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK, room } from '../test/fixtures'
import { apiError, fakeApi } from '../test/fakeApi'
import { renderWithClient } from '../test/render'
import { SwipeDeck } from './SwipeDeck'

function renderDeck(startIndex = 0) {
  const onFinished = vi.fn()
  const onRestart = vi.fn()
  renderWithClient(
    <SwipeDeck
      code="ABC234"
      memberToken="token-1"
      deck={DECK}
      startIndex={startIndex}
      onFinished={onFinished}
      onRestart={onRestart}
    />,
  )
  return { onFinished, onRestart }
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

  it('finishes with the room once the server reports a Match', async () => {
    const matched = room({ status: 'MATCHED', matchedDish: DECK[0] })
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: matched }) })
    const { onFinished } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Thích' }))

    await waitFor(() => expect(onFinished).toHaveBeenCalledWith(matched))
    expect(calls[0].body).toEqual({ dishId: 11, liked: true })
  })

  it('swipes with the arrow keys', async () => {
    const calls = fakeApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    renderDeck()

    fireEvent.keyDown(window, { key: 'ArrowLeft' })

    await waitFor(() => expect(calls).toHaveLength(1))
    expect(calls[0].body).toEqual({ dishId: 11, liked: false })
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
    fakeApi({ 'POST /rooms/ABC234/swipes': () => apiError(409, 'ROOM_EXPIRED') })
    const { onRestart } = renderDeck()

    fireEvent.click(screen.getByRole('button', { name: 'Thích' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Phiên quẹt đã hết hạn.')
    expect(screen.getByRole('button', { name: 'Thích' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu lại' }))
    expect(onRestart).toHaveBeenCalled()
  })
})
