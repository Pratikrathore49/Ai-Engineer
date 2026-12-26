// src/shared/lib/validation.ts
import { z } from 'zod'

// ── Primitives (reused across schemas) ───────────────────────────
const emailField = z
  .string()
  .min(1, 'Email is required')
  .email('Enter a valid email address')

const passwordField = z
  .string()
  .min(1, 'Password is required')
  .min(8, 'Password must be at least 8 characters')

const fullNameField = z
  .string()
  .min(1, 'Full name is required')
  .max(100, 'Full name is too long')

// ── Auth schemas ──────────────────────────────────────────────────
export const loginSchema = z.object({
  email: emailField,
  password: z.string().min(1, 'Password is required'),
})

export const registerSchema = z.object({
  full_name: fullNameField,
  email: emailField,
  password: passwordField,
})

// ── Inferred types (use these in your components) ─────────────────
export type LoginFields = z.infer<typeof loginSchema>
export type RegisterFields = z.infer<typeof registerSchema>
