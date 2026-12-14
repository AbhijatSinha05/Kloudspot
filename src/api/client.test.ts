import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, apiRequest, setTokenGetter, setUnauthorizedHandler } from './client'

describe('apiRequest', () => {
  afterEach(() => {
    setTokenGetter(null)
    setUnauthorizedHandler(null)
    vi.restoreAllMocks()
  })

  it('attaches Bearer token when present and parses JSON', async () => {
    setTokenGetter(() => 'jwt-abc')
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ ok: true }), { status: 200 }),
    )

    const res = await apiRequest<{ ok: boolean }>('/api/sites')
    expect(res).toEqual({ ok: true })
    const [, init] = fetchSpy.mock.calls[0]
    expect(new Headers(init?.headers).get('Authorization')).toBe('Bearer jwt-abc')
  })

  it('invokes unauthorized handler and throws ApiError on 401', async () => {
    const onUnauth = vi.fn()
    setUnauthorizedHandler(onUnauth)
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ message: 'Unauthorized' }), { status: 401 }),
    )

    await expect(apiRequest('/api/sites')).rejects.toBeInstanceOf(ApiError)
    expect(onUnauth).toHaveBeenCalledTimes(1)
  })
})
