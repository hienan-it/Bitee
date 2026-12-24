import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DECK, TAG_GROUPS, room } from '../test/fixtures'
import { apiError, fakeApi, type Call } from '../test/fakeApi'
import { renderWithClient } from '../test/render'
import { FilterScreen } from './FilterScreen'

/** Counts follow the query string: any filter with a region matches no dish, others match DECK. */
function filterApi(overrides: Parameters<typeof fakeApi>[0] = {}) {
  return fakeApi({
    'GET /tags': () => ({ body: TAG_GROUPS }),
    'GET /dishes*': (call) => ({ body: call.path.includes('region=') ? [] : DECK }),
    ...overrides,
  })
}

const created = { status: 201, body: { code: 'ABC234', memberId: 7, memberToken: 'token-1', room: room() } }
const roomPost = (calls: Call[]) => calls.find((c) => c.method === 'POST' && c.path === '/rooms')

describe('FilterScreen', () => {
  it('lists the tag groups and regions as toggles, nothing chosen at first', async () => {
    filterApi()
    renderWithClient(<FilterScreen onStarted={vi.fn()} />)

    expect(await screen.findByRole('group', { name: 'Bữa nào?' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Vị gì?' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Kiểu món' })).toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Vùng miền' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cay', pressed: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Miền Trung', pressed: false })).toBeInTheDocument()
    expect(await screen.findByText('3 món phù hợp')).toBeInTheDocument()
  })

  it('starts a solo room with the chosen tags', async () => {
    const calls = filterApi({ 'POST /rooms': () => created })
    const onStarted = vi.fn()
    renderWithClient(<FilterScreen onStarted={onStarted} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Bữa sáng' }))
    fireEvent.click(screen.getByRole('button', { name: 'Cay' }))
    fireEvent.click(screen.getByRole('button', { name: 'Bữa sáng' }))
    fireEvent.click(screen.getByRole('button', { name: 'Món nước' }))
    expect(screen.getByRole('button', { name: 'Cay', pressed: true })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bữa sáng', pressed: false })).toBeInTheDocument()
    await waitFor(() => expect(calls.some((c) => c.path === '/dishes?tags=5%2C9')).toBe(true))
    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))

    await waitFor(() =>
      expect(onStarted).toHaveBeenCalledWith({ code: 'ABC234', memberId: 7, memberToken: 'token-1' }),
    )
    expect(roomPost(calls)?.body).toEqual({ solo: true, filters: { tags: [5, 9], regions: [] } })
  })

  it('blocks starting when nothing matches, and clears the choice on request', async () => {
    filterApi()
    renderWithClient(<FilterScreen onStarted={vi.fn()} />)

    fireEvent.click(await screen.findByRole('button', { name: 'Miền Bắc' }))

    expect(await screen.findByText(/Không có món nào hợp với lựa chọn này/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bắt đầu quẹt' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Bỏ chọn tất cả' }))
    expect(await screen.findByText('3 món phù hợp')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Miền Bắc', pressed: false })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Bắt đầu quẹt' })).toBeEnabled()
  })

  it('keeps the filters it was opened with', async () => {
    filterApi()
    renderWithClient(<FilterScreen initialFilters={{ tags: [5], regions: [] }} onStarted={vi.fn()} />)

    expect(await screen.findByRole('button', { name: 'Cay', pressed: true })).toBeInTheDocument()
  })

  it('explains a server refusal to create the room', async () => {
    filterApi({ 'POST /rooms': () => apiError(400, 'NO_DISHES') })
    renderWithClient(<FilterScreen onStarted={vi.fn()} />)
    await screen.findByText('3 món phù hợp')

    fireEvent.click(screen.getByRole('button', { name: 'Bắt đầu quẹt' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Không có món nào hợp với lựa chọn của bạn.')
  })

  it('offers a retry when the tags cannot be loaded', async () => {
    let fail = true
    filterApi({ 'GET /tags': () => (fail ? 'network-error' : { body: TAG_GROUPS }) })
    renderWithClient(<FilterScreen onStarted={vi.fn()} />)

    expect(await screen.findByRole('alert')).toHaveTextContent('Không kết nối được máy chủ')
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByRole('button', { name: 'Cay' })).toBeInTheDocument()
  })

  it('offers a retry when the matching count cannot be loaded', async () => {
    let fail = true
    filterApi({ 'GET /dishes*': () => (fail ? 'network-error' : { body: DECK }) })
    renderWithClient(<FilterScreen onStarted={vi.fn()} />)

    expect(await screen.findByText(/Không đếm được số món/)).toBeInTheDocument()
    fail = false
    fireEvent.click(screen.getByRole('button', { name: 'Thử lại' }))

    expect(await screen.findByText('3 món phù hợp')).toBeInTheDocument()
  })
})
