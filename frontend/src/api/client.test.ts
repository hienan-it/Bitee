import { describe, expect, it } from 'vitest'
import { apiError, fakeApi } from '../test/fakeApi'
import { ApiError, apiRequest } from './client'

describe('apiRequest', () => {
  it('returns the JSON body and sends JSON with the given headers', async () => {
    const calls = fakeApi({ 'POST /things': () => ({ body: { ok: true } }) })

    const result = await apiRequest('/things', { method: 'POST', body: { a: 1 }, headers: { 'X-Test': 'yes' } })

    expect(result).toEqual({ ok: true })
    expect(calls[0].body).toEqual({ a: 1 })
    expect(calls[0].headers).toMatchObject({ 'Content-Type': 'application/json', 'X-Test': 'yes' })
  })

  it('turns an error body into an ApiError with its code', async () => {
    fakeApi({ 'GET /rooms/NOPE00': () => apiError(404, 'ROOM_NOT_FOUND') })

    const error = await apiRequest('/rooms/NOPE00').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 404, code: 'ROOM_NOT_FOUND' })
  })

  it('falls back to HTTP_<status> when the error body is not ours', async () => {
    fakeApi({ 'GET /x': () => ({ status: 502, body: 'Bad Gateway' }) })

    await expect(apiRequest('/x')).rejects.toMatchObject({ status: 502, code: 'HTTP_502' })
  })

  it('reports a failed connection as NETWORK_ERROR', async () => {
    fakeApi({ 'GET /x': () => 'network-error' })

    await expect(apiRequest('/x')).rejects.toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
  })
})
