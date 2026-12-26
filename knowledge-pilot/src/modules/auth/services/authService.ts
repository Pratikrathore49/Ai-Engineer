// src/modules/auth/services/authService.ts
// Auth API calls.
// WHY: centralize auth endpoints so pages/components don't duplicate request logic.

import { apiClient } from '@/infrastructure/api/client'
import type { AuthResponse, LoginPayload, RegisterPayload, User } from '../types'

export async function register(payload: RegisterPayload): Promise<AuthResponse> {
  // Backend sets HttpOnly JWT cookie in response; frontend only needs returned user.
  const res = await apiClient.post<AuthResponse>('/auth/register', payload)
  return res.data
}

export async function login(payload: LoginPayload): Promise<AuthResponse> {
  // Cookie-based auth: browser stores cookie automatically (withCredentials enabled).
  const res = await apiClient.post<AuthResponse>('/auth/login', payload)
  return res.data
}

export async function me(): Promise<User> {
  // Used on app load/refresh to restore session from cookie.
  const res = await apiClient.get<User>('/auth/me')
  return res.data
}

export async function logout(): Promise<void> {
  // Server clears cookie; frontend then clears local user state.
  await apiClient.post('/auth/logout')
}
