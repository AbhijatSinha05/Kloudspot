import React, { createContext, useContext, useEffect, useRef, useState } from 'react'

type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const STORAGE_KEY = 'kloudspot_theme'
const ThemeContext = createContext<ThemeContextValue | null>(null)

function getInitialTheme(): Theme {
  if (typeof window === 'undefined') return 'light'
  return window.localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light'
}

function suppressTransitionsForFrame(applyChange: () => void) {
  const style = document.createElement('style')
  style.append(document.createTextNode('*,*::before,*::after{transition:none !important}'))
  document.head.append(style)

  applyChange()
  void document.body.offsetHeight

  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => style.remove())
  })
}

/** Provides light/dark theme state with transition suppression on switch. */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const isFirstMount = useRef(true)

  useEffect(() => {
    const apply = () => {
      document.documentElement.classList.toggle('dark', theme === 'dark')
      window.localStorage.setItem(STORAGE_KEY, theme)
    }

    if (isFirstMount.current) {
      isFirstMount.current = false
      apply()
      return
    }

    suppressTransitionsForFrame(apply)
  }, [theme])

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

/** Returns current theme and setters from the nearest ThemeProvider. */
export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
