import type { ReactNode } from 'react'
import { QueryProvider } from './QueryProvider'
import { ThemeProvider } from './ThemeProvider'
import { AuthProvider } from '@/modules/auth/context/AuthContext'

interface AppProviderProps {
  children: ReactNode
}

export function AppProvider({ children }: AppProviderProps) {
  return (
    // ThemeProvider wraps the app so theme state is available everywhere (layout, panels, pages).
    <ThemeProvider>
      <QueryProvider>
        {/* AuthProvider restores cookie session (/auth/me) and exposes user state to routes/layout. */}
        <AuthProvider>{children}</AuthProvider>
      </QueryProvider>
    </ThemeProvider>
  )
}
