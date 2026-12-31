import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import App from './App'
import { localDay } from './basket/day'
import { loadBasket } from './basket/storage'
import { DECK, TAG_GROUPS, room, storeBasket } from './test/fixtures'
import { apiError, fakeApi } from './test/fakeApi'
import { renderWithClient } from './test/render'

const SESSION_KEY = 'bitee.session'
const STORED = JSON.stringify({ code: 'ABC234', memberId: 7, memberToken: 'token-1' })
const SPICY = { tags: [5], regions: [] }

function soloApi(overrides: Parameters<typeof fakeApi>[0] = {}) {
  return fakeApi({
    'GET /tags': () => ({ body: TAG_GROUPS }),
    'GET /dishes': () => ({ body: DECK }),
    'GET /dishes?tags=5': () => ({ body: DECK }),
    'POST /rooms': () => ({
      status: 201,
      body: { code: 'ABC234', memberId: 7, memberToken: 'token-1', room: room({ filters: SPICY }) },
    }),
    'GET /rooms/ABC234': () => ({ body: room({ filters: SPICY }) }),
    'GET /rooms/ABC234/deck': () => ({ body: DECK }),
    'POST /rooms/ABC234/pick': () => ({
      body: room({ status: 'MATCHED', matchedDish: DECK[0], filters: SPICY }),
    }),
    ...overrides,
  })
}

describe('App', () => {
  it('goes from filters to swiping to the Match, and back to the same filters', async () => {
    const calls = soloApi()
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Cay' }))
    await screen.findByText('3 món phù hợp')
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))
    expect(await screen.findByRole('heading', { name: 'Phở bò' })).toBeInTheDocument()
    expect(calls.find((c) => c.path === '/rooms')?.body).toEqual({ solo: true, filters: SPICY })
    expect(localStorage.getItem(SESSION_KEY)).toBe(STORED)

    fireEvent.click(screen.getByRole('button', { name: 'Chốt' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt món này' }))
    expect(await screen.findByRole('heading', { name: 'Chốt món!' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Đổi bộ lọc' }))
    expect(await screen.findByRole('button', { name: 'Cay', pressed: true })).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('keeps considered dishes over a reload and empties the basket after a choice', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    const calls = soloApi({ 'POST /rooms/ABC234/swipes': () => ({ body: room() }) })
    const first = renderWithClient(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Xem xét' }))
    expect(await screen.findByRole('button', { name: 'Giỏ xem xét: 1 trên 10 món' })).toBeInTheDocument()
    await waitFor(() => expect(calls.some((c) => c.path.endsWith('/swipes'))).toBe(true))

    first.unmount()
    renderWithClient(<App />)
    fireEvent.click(await screen.findByRole('button', { name: 'Giỏ xem xét: 1 trên 10 món' }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt Phở bò' }))

    expect(await screen.findByRole('heading', { name: 'Chốt món!' })).toBeInTheDocument()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(calls.at(-1)?.body).toEqual({ dishId: 11 })
    expect(loadBasket()).toMatchObject({ dishes: [], previous: [{ dishes: [{ id: 11 }], chosen: { id: 11 } }], limited: true })
  })

  it.each([
    ['there is no session', null],
    ['the session has expired', STORED],
  ])('opens a new room to choose a basket dish when %s', async (_, stored) => {
    if (stored) localStorage.setItem(SESSION_KEY, stored)
    storeBasket([DECK[1]])
    const matched = room({ code: 'NEW234', status: 'MATCHED', matchedDish: DECK[1] })
    const calls = soloApi({
      'POST /rooms': () => ({
        status: 201,
        body: { code: 'NEW234', memberId: 8, memberToken: 'token-2', room: room({ code: 'NEW234' }) },
      }),
      'POST /rooms/ABC234/pick': () => apiError(409, 'ROOM_EXPIRED'),
      'POST /rooms/NEW234/pick': () => ({ body: matched }),
    })
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: /Giỏ xem xét/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt Bún chả' }))

    expect(await screen.findByRole('heading', { name: 'Chốt món!' })).toBeInTheDocument()
    expect(calls.at(-1)).toMatchObject({ path: '/rooms/NEW234/pick', body: { dishId: 12 } })
    expect(JSON.parse(localStorage.getItem(SESSION_KEY)!)).toMatchObject({ code: 'NEW234' })
  })

  it('keeps the basket and explains when choosing from it fails', async () => {
    storeBasket([DECK[1]])
    soloApi({ 'POST /rooms': () => 'network-error' })
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: /Giỏ xem xét/ }))
    fireEvent.click(screen.getByRole('button', { name: 'Chốt Bún chả' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
    expect(screen.getByRole('button', { name: 'Chốt Bún chả' })).toBeEnabled()
  })

  it("puts yesterday's basket away and brings it back on request", async () => {
    storeBasket([DECK[0], DECK[1]], { day: '2020-01-31' })
    soloApi()
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Giỏ xem xét: 0 trên 10 món' }))
    expect(screen.getByText('31/01')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: /^Khôi phục giỏ 1/ }))

    expect(screen.getByRole('button', { name: 'Chốt Bún chả' })).toBeInTheDocument()
    expect(screen.queryByText(/Giỏ trước đó/)).not.toBeInTheDocument()
    expect(loadBasket()).toEqual({ day: localDay(), dishes: [DECK[0], DECK[1]], previous: [], limited: true })
  })

  it('puts the basket away when the app comes back to the front on another day', async () => {
    storeBasket([DECK[0]])
    soloApi()
    renderWithClient(<App />)
    await screen.findByRole('button', { name: 'Giỏ xem xét: 1 trên 10 món' })

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    vi.useFakeTimers({ now: tomorrow, toFake: ['Date'] })
    try {
      fireEvent(document, new Event('visibilitychange'))
      expect(screen.getByRole('button', { name: 'Giỏ xem xét: 0 trên 10 món' })).toBeInTheDocument()
    } finally {
      vi.useRealTimers()
    }
  })

  it('resumes a stored session after the cards already swiped', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    soloApi({
      'GET /rooms/ABC234': () => ({
        body: room({ members: [{ id: 7, displayName: 'Bạn', swipedCount: 1, finished: false }] }),
      }),
    })

    renderWithClient(<App />)

    expect(await screen.findByText('2 / 3')).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 2 }).at(-1)).toHaveTextContent('Bún chả')
  })

  it('shows the result of a stored session that already finished', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    soloApi({ 'GET /rooms/ABC234': () => ({ body: room({ status: 'EXHAUSTED' }) }) })

    renderWithClient(<App />)

    expect(await screen.findByText('Hết món rồi mà bạn chưa chốt món nào.')).toBeInTheDocument()
  })

  it('offers a restart when the stored session no longer exists', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    soloApi({ 'GET /rooms/ABC234': () => apiError(404, 'ROOM_NOT_FOUND') })
    renderWithClient(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Không tìm thấy phiên quẹt này.')
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu lại' }))

    await waitFor(() => expect(screen.getByRole('heading', { name: 'Hôm nay ăn gì?' })).toBeInTheDocument())
    expect(localStorage.getItem(SESSION_KEY)).toBeNull()
  })

  it('opens the image credits from the filter screen and comes back', async () => {
    soloApi()
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Nguồn ảnh' }))
    expect(await screen.findByRole('heading', { name: 'Nguồn ảnh' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Quay lại' }))
    expect(await screen.findByRole('group', { name: 'Vùng miền' })).toBeInTheDocument()
  })

  it('offers a retry, not only a restart, when the session cannot be loaded for lack of network', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    let fail = true
    soloApi({ 'GET /rooms/ABC234': () => (fail ? 'network-error' : { body: room() }) })
    renderWithClient(<App />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
    expect(screen.getByRole('button', { name: 'Bắt đầu lại' })).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('heading', { name: 'Phở bò' })).toBeInTheDocument()
    expect(localStorage.getItem(SESSION_KEY)).toBe(STORED)
  })

  it('offers no retry when the session is gone for good', async () => {
    localStorage.setItem(SESSION_KEY, STORED)
    soloApi({ 'GET /rooms/ABC234': () => apiError(404, 'ROOM_NOT_FOUND') })
    renderWithClient(<App />)

    await screen.findByRole('alert')
    expect(screen.queryByRole('button', { name: 'Thử lại' })).not.toBeInTheDocument()
  })

  it('opens each screen at the top', async () => {
    soloApi()
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderWithClient(<App />)

    fireEvent.click(await screen.findByRole('button', { name: 'Nguồn ảnh' }))
    await screen.findByRole('heading', { name: 'Nguồn ảnh' })

    expect(scrollTo).toHaveBeenLastCalledWith(0, 0)
    expect(scrollTo).toHaveBeenCalledTimes(2)
    scrollTo.mockRestore()
  })
})
