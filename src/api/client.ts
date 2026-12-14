export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://hiring-dev.internal.kloudspot.com'

export const DEFAULT_TIMEOUT_MS = 25_000

/** Represents an HTTP or timeout error returned by the Kloudspot backend API. */
export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let tokenGetter: (() => string | null) | null = null
let unauthorizedHandler: (() => void) | null = null

export function setTokenGetter(getter: (() => string | null) | null) {
  tokenGetter = getter
}

export function setUnauthorizedHandler(handler: (() => void) | null) {
  unauthorizedHandler = handler
}

function formatHttpFallbackMessage(status: number): string {
  if (status === 504) {
    return 'Gateway timeout (504). The analytics server took too long to respond — please retry.'
  }
  if (status === 502 || status === 503) {
    return `Service temporarily unavailable (${status}). Please retry in a moment.`
  }
  return `Request failed (${status})`
}

function sanitizeErrorText(text: string, status: number): string {
  const trimmed = text.trim()
  if (!trimmed || /^<!doctype|^<html/i.test(trimmed)) {
    return formatHttpFallbackMessage(status)
  }
  return trimmed
}

/** Sends a JSON request to the backend API with Bearer auth, timeout, and clean HTML error handling. */
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: { skipAuth?: boolean; timeoutMs?: number } = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const token = options.skipAuth ? null : tokenGetter?.()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS
  let timedOut = false

  const timeoutId = setTimeout(() => {
    timedOut = true
    controller.abort()
  }, timeoutMs)

  const onExternalAbort = () => controller.abort()
  init.signal?.addEventListener('abort', onExternalAbort, { once: true })

  let res: Response
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      signal: controller.signal,
    })
  } catch (err) {
    if (timedOut || (err instanceof DOMException && err.name === 'TimeoutError')) {
      throw new ApiError(
        504,
        'Request timed out. The analytics server is taking too long to respond — please retry.',
      )
    }
    throw err
  } finally {
    clearTimeout(timeoutId)
    init.signal?.removeEventListener('abort', onExternalAbort)
  }

  let payload: unknown = null
  const text = await res.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: sanitizeErrorText(text, res.status) }
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !options.skipAuth) {
      unauthorizedHandler?.()
    }
    const errObj = payload as { errorMessage?: string; message?: string } | null
    const message =
      errObj?.errorMessage || errObj?.message || formatHttpFallbackMessage(res.status)
    throw new ApiError(res.status, message)
  }

  return payload as T
}
