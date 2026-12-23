import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { DECK, room } from './test/fixtures'
import { apiError, fakeApi } from './test/fakeApi'
import { renderWithClient } from './test/render'

const SESSION_KEY = 'bitee.session'

function soloApi(overrides: Parameters<typeof fakeApi>[0] = {}) {
  return fakeApi({
    'POST /rooms': () => ({ status: 201, body: { code: 'ABC234', memberId: 7, memberToken: 'token-1', room: room() } }),
    'GET /rooms/ABC234': () => ({ body: room() }),
    'GET /rooms/ABC234/deck': () => ({ body: DECK }),
    'POST /rooms/ABC234/swipes': () => ({ body: room({ status: 'MATCHED', matchedDish: DECK[0] }) }),
    ...overrides,
  })
}

describe('App', () => {
  it('starts a solo session and shows the first card', async () => {
    const calls = soloApi()
    renderWithClient(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))

    expect(await screen.findByRole('heading', { name: 'Phở bò' })).toBeInTheDocument()
    expect(calls.find((c) => c.method === 'POST')?.body).toEqual({ solo: true })
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toEqual({
      code: 'ABC234',
      memberId: 7,
      memberToken: 'token-1',
    })
  })

  it('ends on the Match and starts over with "Chơi lại"', async () => {
    soloApi()
    renderWithClient(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))
    await screen.findByRole('heading', { name: 'Phở bò' })

    fireEvent.click(screen.getByRole('button', { name: 'Thích' }))

    expect(await screen.findByText('Chốt món')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Phở bò' })).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Chơi lại' }))
    expect(screen.getByRole('button', { name: 'Bắt đầu quẹt' })).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('resumes a stored session after the cards already swiped', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ code: 'ABC234', memberId: 7, memberToken: 'token-1' }))
    soloApi({
      'GET /rooms/ABC234': () => ({
        body: room({ members: [{ id: 7, displayName: 'Bạn', swipedCount: 1, finished: false }] }),
      }),
    })

    renderWithClient(<App />)

    expect(await screen.findByText('2 / 3')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).at(-1)).toHaveTextContent('Bún chả')
  })

  it('shows the end of a stored session that already finished', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ code: 'ABC234', memberId: 7, memberToken: 'token-1' }))
    soloApi({ 'GET /rooms/ABC234': () => ({ body: room({ status: 'EXHAUSTED' }) }) })

    renderWithClient(<App />)

    expect(await screen.findByText('Hết món rồi mà chưa chọn được món nào.')).toBeInTheDocument()
  })

  it('offers a restart when the stored session no longer exists', async () => {
    localStorage.setItem(SESSION_KEY, JSON.stringify({ code: 'ABC234', memberId: 7, memberToken: 'token-1' }))
    soloApi({ 'GET /rooms/ABC234': () => apiError(404, 'ROOM_NOT_FOUND') })
    renderWithClient(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm thấy phiên quẹt này.')
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu lại' }))

    await waitFor(() => expect(screen.getByRole('button', { name: 'Bắt đầu quẹt' })).toBeInTheDocument())
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('explains when the session cannot be created', async () => {
    soloApi({ 'POST /rooms': () => 'network-error' })
    renderWithClient(<App />)

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
  })
})
