import { apiRequest } from './client'
import type { LoginRequest, LoginResponse } from './types'

/** Authenticates user credentials and returns a JWT token. */
export function loginApi(body: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>(
    '/api/auth/login',
    { method: 'POST', body: JSON.stringify(body) },
    { skipAuth: true },
  )
}
