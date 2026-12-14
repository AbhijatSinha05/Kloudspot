export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'https://hiring-dev.internal.kloudspot.com'

/** Represents an HTTP error returned by the Kloudspot backend API. */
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

/** Sends a JSON request to the backend API, attaching Bearer auth unless `skipAuth` is set. */
export async function apiRequest<T>(
  path: string,
  init: RequestInit = {},
  options: { skipAuth?: boolean } = {},
): Promise<T> {
  const headers = new Headers(init.headers)
  if (!headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json')
  }
  const token = options.skipAuth ? null : tokenGetter?.()
  if (token) {
    headers.set('Authorization', `Bearer ${token}`)
  }

  const res = await fetch(`${API_BASE_URL}${path}`, { ...init, headers })

  let payload: unknown = null
  const text = await res.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { message: text }
    }
  }

  if (!res.ok) {
    if (res.status === 401 && !options.skipAuth) {
      unauthorizedHandler?.()
    }
    const errObj = payload as { errorMessage?: string; message?: string } | null
    const message = errObj?.errorMessage || errObj?.message || `Request failed (${res.status})`
    throw new ApiError(res.status, message)
  }

  return payload as T
}
