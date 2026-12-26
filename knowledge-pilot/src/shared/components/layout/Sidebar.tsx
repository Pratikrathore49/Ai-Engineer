import { LayoutDashboard, Search, Settings, Files, Sparkles, LogOut } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '@/modules/auth/context/AuthContext'

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'My Documents', path: '/documents', icon: Files },
  { label: 'Search', path: '/search', icon: Search },
]

export function Sidebar() {
  const { user, logout } = useAuth()
  return (
    // Sidebar uses semantic tokens so it adapts to light/dark without per-component color rewrites.
    <aside className="w-64 min-w-[256px] h-screen bg-surface/70 backdrop-blur-xl border-r border-border flex flex-col overflow-hidden">
      <div className="px-5 py-5 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-brand to-indigo-600 text-brand-contrast shadow-lg shadow-brand/20">
            <Sparkles size={16} />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-success border-2 border-surface" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-text-primary leading-tight tracking-tight">KnowledgePilot</p>
            <p className="text-[10px] text-brand font-medium tracking-[0.18em] uppercase">AI Workspace</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-2 text-[10px] font-semibold tracking-[0.16em] text-text-muted uppercase">Workspace</p>
      </div>

      <nav className="flex-1 px-3 space-y-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 border ${
                  isActive
                    ? 'bg-brand-soft text-text-primary border-brand/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'text-text-muted border-transparent hover:bg-surface-muted hover:text-text-primary'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${isActive ? 'bg-brand/15 text-brand' : 'text-text-muted group-hover:text-text-primary'}`}>
                    <Icon size={16} />
                  </span>
                  <span className="flex-1 font-medium">{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto p-4 border-t border-border space-y-3">
        <div className="rounded-xl border border-border bg-surface-muted/80 p-3">
          <p className="text-xs font-medium text-text-primary">{user?.full_name || user?.email || 'Signed in user'}</p>
          <p className="text-[11px] text-text-muted mt-1 leading-relaxed">
            Role: <span className="uppercase">{user?.role || 'user'}</span> • Your documents are private to your account.
          </p>
        </div>
        <button
          onClick={() => void logout()}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 group text-text-muted hover:bg-surface-muted hover:text-text-primary border border-transparent"
          title="Logout"
        >
          <span className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted group-hover:text-text-primary">
            <LogOut size={16} />
          </span>
          <span className="font-medium">Logout</span>
        </button>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 group ${
              isActive ? 'bg-brand-soft text-text-primary border border-brand/30' : 'text-text-muted hover:bg-surface-muted hover:text-text-primary border border-transparent'
            }`
          }
        >
          <span className="w-7 h-7 rounded-lg flex items-center justify-center text-text-muted group-hover:text-text-primary">
            <Settings size={16} className="group-hover:rotate-45 transition-transform duration-300" />
          </span>
          <span className="font-medium">Settings</span>
        </NavLink>
      </div>
    </aside>
  )
}
