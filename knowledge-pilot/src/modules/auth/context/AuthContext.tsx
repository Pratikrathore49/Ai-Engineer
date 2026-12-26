// src/modules/auth/context/AuthContext.tsx
// Global auth state for the frontend.
//
// WHY CONTEXT:
// - Many components need current user (layout, protected routes, pages).
// - We restore session from HttpOnly cookie via /auth/me on app load.
// - We keep only non-sensitive user profile in memory (no JWT token in JS).

import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import * as authApi from '../services/authService'
import type { LoginPayload, RegisterPayload, User } from '../types'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (payload: LoginPayload) => Promise<void>
  register: (payload: RegisterPayload) => Promise<void>
  logout: () => Promise<void>
  refreshMe: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const refreshMe = async () => {
    try {
      const me = await authApi.me()
      setUser(me)
    } catch {
      // 401 means no valid cookie/session; that's normal when logged out.
      setUser(null)
    }
  }

  useEffect(() => {
    // Restore session on first load (cookie is sent automatically by browser).
    void (async () => {
      await refreshMe()
      setIsLoading(false)
    })()
  }, [])

  const value = useMemo<AuthContextValue>(() => ({
    user,
    isLoading,
    isAuthenticated: !!user,
    async login(payload) {
      const res = await authApi.login(payload)
      setUser(res.user)
    },
    async register(payload) {
      const res = await authApi.register(payload)
      setUser(res.user)
    },
    async logout() {
      try {
        await authApi.logout()
      } finally {
        // Always clear local state even if request fails (e.g. expired session).
        setUser(null)
      }
    },
    refreshMe,
  }), [user, isLoading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
