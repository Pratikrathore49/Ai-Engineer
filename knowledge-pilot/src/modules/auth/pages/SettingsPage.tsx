// src/modules/auth/pages/SettingsPage.tsx
// Simple account/settings page.
// WHY: gives users a place to confirm their authenticated identity/role and logout.
// Also demonstrates RBAC info in UI (admin vs user) after JWT-cookie login.

import { Shield, UserCircle2, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export function SettingsPage() {
  const { user, logout } = useAuth()

  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-muted border border-border text-text-secondary text-[11px] mb-3">
          <Shield size={12} className="text-brand" />
          Account & Security
        </div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">Settings</h1>
        <p className="text-text-muted text-sm mt-1.5">Manage your session and view your access role.</p>
      </div>

      <div className="rounded-2xl border border-border bg-surface/80 p-6 max-w-2xl">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-brand-soft border border-brand/20 flex items-center justify-center">
            <UserCircle2 className="text-brand" size={22} />
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-text-muted">Signed in as</p>
            <p className="text-lg font-semibold text-text-primary truncate">{user?.full_name || 'User'}</p>
            <p className="text-sm text-text-secondary truncate">{user?.email}</p>
            <div className="mt-3 inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-muted border border-border text-xs text-text-secondary">
              <span className="text-text-muted">Role:</span>
              <span className="font-medium uppercase text-text-primary">{user?.role}</span>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-5 border-t border-border">
          <p className="text-sm font-medium text-text-primary">Session</p>
          <p className="text-xs text-text-muted mt-1">Authentication uses a secure HttpOnly JWT cookie. Logging out clears the cookie.</p>
          <button
            onClick={() => void logout()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-muted hover:bg-surface-elevated border border-border text-sm text-text-primary"
          >
            <LogOut size={15} />
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}
