import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { loginApi } from '@/api/auth'
import { setTokenGetter, setUnauthorizedHandler } from '@/api/client'
import { clearPersistedQueryCache } from '@/lib/queryCache'

const TOKEN_KEY = 'kloudspot_token'
const EMAIL_KEY = 'kloudspot_email'

interface AuthContextValue {
  token: string | null
  email: string | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

// Default synchronous getter reads directly from sessionStorage so initial queries always see persisted auth.
setTokenGetter(() =>
  typeof window !== 'undefined' ? window.sessionStorage.getItem(TOKEN_KEY) : null,
)

/** Manages JWT session state, storage persistence, and automatic 401 logout handling. */
export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => sessionStorage.getItem(TOKEN_KEY))
  const [email, setEmail] = useState<string | null>(() => sessionStorage.getItem(EMAIL_KEY))

  const logout = useCallback(() => {
    sessionStorage.removeItem(TOKEN_KEY)
    sessionStorage.removeItem(EMAIL_KEY)
    clearPersistedQueryCache()
    setTokenGetter(() => null)
    setToken(null)
    setEmail(null)
  }, [])

  useEffect(() => {
    setTokenGetter(() => token)
  }, [token])

  useEffect(() => {
    setUnauthorizedHandler(logout)
    return () => setUnauthorizedHandler(null)
  }, [logout])

  const login = useCallback(async (userEmail: string, password: string) => {
    const res = await loginApi({ email: userEmail, password })
    if (!res.token) throw new Error('Authentication succeeded without token')
    sessionStorage.setItem(TOKEN_KEY, res.token)
    sessionStorage.setItem(EMAIL_KEY, userEmail)
    setTokenGetter(() => res.token)
    setToken(res.token)
    setEmail(userEmail)
  }, [])

  return (
    <AuthContext.Provider
      value={{
        token,
        email,
        isAuthenticated: Boolean(token),
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

/** Accesses authenticated session state and actions. */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
