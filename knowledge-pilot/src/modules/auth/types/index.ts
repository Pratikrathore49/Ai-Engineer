// src/modules/auth/types/index.ts
// Shared frontend auth types.
// WHY: keeps API response shapes explicit and avoids `any` in auth flows.

export interface User {
  id: string
  email: string
  full_name: string
  role: 'user' | 'admin' | string
  is_active: boolean
}

export interface AuthResponse {
  message: string
  user: User
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  email: string
  password: string
  full_name?: string
}
