// src/modules/auth/pages/RegisterPage.tsx
// Registration page for JWT-cookie auth.

import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setLoading(true)
    try {
      await register({ email, password, full_name: fullName })
      navigate('/', { replace: true })
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Registration failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-app-bg text-text-primary flex items-center justify-center p-6">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl">
        <h1 className="text-2xl font-semibold">Create account</h1>
        <p className="text-sm text-text-muted mt-1">Register to keep your documents private.</p>

        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-sm mb-1 text-text-secondary">Full name</label>
            <input className="w-full px-3 py-2 rounded-lg bg-app-bg-muted border border-border outline-none focus:border-brand/60"
              value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="block text-sm mb-1 text-text-secondary">Email</label>
            <input className="w-full px-3 py-2 rounded-lg bg-app-bg-muted border border-border outline-none focus:border-brand/60"
              type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>
          <div>
            <label className="block text-sm mb-1 text-text-secondary">Password</label>
            <input className="w-full px-3 py-2 rounded-lg bg-app-bg-muted border border-border outline-none focus:border-brand/60"
              type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={8} required />
            <p className="text-[11px] text-text-muted mt-1">Minimum 8 characters.</p>
          </div>
          {error && <p className="text-sm text-danger">{error}</p>}
          <button disabled={loading} className="w-full py-2.5 rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast font-medium disabled:opacity-60">
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="text-sm text-text-muted mt-4">
          Already have an account? <Link to="/login" className="text-brand hover:underline">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
