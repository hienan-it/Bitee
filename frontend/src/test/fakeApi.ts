import { vi } from 'vitest'

export interface Call {
  method: string
  path: string
  headers: Record<string, string>
  body: unknown
}

type Reply = { status?: number; body: unknown } | 'network-error'
type Handler = (call: Call) => Reply | Promise<Reply>

/**
 * Replaces `fetch` with routes keyed by "METHOD /path" (path without /api/v1, query included).
 * A key ending in `*` matches any path starting with what comes before it; exact keys win.
 * Returns the list of calls, for assertions.
 */
export function fakeApi(routes: Record<string, Handler>): Call[] {
  const calls: Call[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init: RequestInit = {}) => {
      const call: Call = {
        method: init.method ?? 'GET',
        path: url.replace(/^\/api\/v1/, ''),
        headers: (init.headers ?? {}) as Record<string, string>,
        body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined,
      }
      calls.push(call)
      const key = `${call.method} ${call.path}`
      const handler =
        routes[key] ??
        Object.entries(routes).find(([route]) => route.endsWith('*') && key.startsWith(route.slice(0, -1)))?.[1]
      if (!handler) {
        return new Response(JSON.stringify({ code: 'NOT_FOUND', message: 'no route in test' }), { status: 404 })
      }
      const reply = await handler(call)
      if (reply === 'network-error') {
        throw new TypeError('Failed to fetch')
      }
      return new Response(JSON.stringify(reply.body), { status: reply.status ?? 200 })
    }),
  )
  return calls
}

export function apiError(status: number, code: string): Reply {
  return { status, body: { code, message: code } }
}
