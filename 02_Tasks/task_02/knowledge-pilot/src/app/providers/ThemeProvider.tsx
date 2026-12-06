import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'

export type Theme = 'light' | 'dark'

interface ThemeContextValue {
  theme: Theme
  setTheme: (theme: Theme) => void
  toggleTheme: () => void
}

const STORAGE_KEY = 'kp-theme'
const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function getInitialTheme(): Theme {
  // Guard for non-browser environments (tests/build tools) to keep this safe.
  if (typeof window === 'undefined') return 'dark'

  // Persisted user preference wins so theme feels consistent across sessions.
  const stored = window.localStorage.getItem(STORAGE_KEY)
  if (stored === 'light' || stored === 'dark') return stored

  // Fall back to OS preference for a polished first-run experience.
  return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

function applyThemeToDocument(theme: Theme) {
  const root = document.documentElement
  // We set a data attribute so CSS variables in globals.css can switch themes centrally.
  root.dataset.theme = theme
  root.style.colorScheme = theme
}

interface ThemeProviderProps {
  children: ReactNode
  defaultTheme?: Theme
}

export function ThemeProvider({ children, defaultTheme }: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => defaultTheme ?? getInitialTheme())

  useEffect(() => {
    applyThemeToDocument(theme)
    // Store preference locally (simple, production-safe for UI theme state).
    window.localStorage.setItem(STORAGE_KEY, theme)
  }, [theme])

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      setTheme: setThemeState,
      // Toggle is used by the header switch; keeping it here avoids duplicated logic in components.
      toggleTheme: () => setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark')),
    }),
    [theme],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme() {
  const context = useContext(ThemeContext)
  // Explicit error makes misuse obvious during development.
  if (!context) throw new Error('useTheme must be used within ThemeProvider')
  return context
}
