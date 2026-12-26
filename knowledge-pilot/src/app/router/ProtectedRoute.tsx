// src/app/router/ProtectedRoute.tsx
// Route guard for authenticated-only pages.
//
// WHY:
// - Requirement: unauthenticated users cannot access protected endpoints/pages.
// - We check auth state from AuthContext (which restores session via /auth/me cookie).
// - While checking session, show a small loading state to avoid redirect flicker.

import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'

interface ProtectedRouteProps {
  children: ReactNode
}

export function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()

  if (isLoading) {
    return <div className="min-h-screen bg-app-bg text-text-muted flex items-center justify-center">Checking session...</div>
  }

  if (!isAuthenticated) {
    // Save attempted path so login can return the user back after success.
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <>{children}</>
}
