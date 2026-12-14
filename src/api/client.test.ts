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

  it('sanitizes HTML 504 gateway error pages instead of exposing raw HTML', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response('<html><head><title>504 Gateway Time-out</title></head></html>', {
        status: 504,
      }),
    )

    await expect(apiRequest('/api/analytics/footfall')).rejects.toMatchObject({
      status: 504,
      message: expect.stringContaining('Gateway timeout (504)'),
    })
  })

  it('aborts hung requests after timeoutMs and throws ApiError 504', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(
      (_input, init) =>
        new Promise((_, reject) => {
          init?.signal?.addEventListener('abort', () => {
            reject(new DOMException('Aborted', 'AbortError'))
          })
        }),
    )

    await expect(
      apiRequest('/api/analytics/dwell', {}, { timeoutMs: 10 }),
    ).rejects.toMatchObject({
      status: 504,
      message: expect.stringContaining('Request timed out'),
    })
  })
})
