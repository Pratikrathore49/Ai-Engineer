// src/infrastructure/api/interceptors.ts
// Central place for axios interceptors (auth/session handling).
//
// WHY:
// - With cookie-based JWT auth, backend returns 401 when session is missing/expired.
// - We redirect to /login for a clean UX instead of leaving pages in broken states.
// - We avoid redirect loops on auth endpoints.

import type { AxiosInstance } from 'axios'

export function setupInterceptors(client: AxiosInstance) {
  client.interceptors.response.use(
    (res) => res,
    (error) => {
      const status = error?.response?.status
      const url = String(error?.config?.url || '')
      const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register') || url.includes('/auth/me')

      // If session expired/invalid, force re-login (cookie auth).
      if (status === 401 && !isAuthEndpoint && typeof window !== 'undefined') {
        const current = window.location.pathname
        if (current !== '/login' && current !== '/register') {
          window.location.href = `/login`
        }
      }
      return Promise.reject(error)
    }
  )
}
