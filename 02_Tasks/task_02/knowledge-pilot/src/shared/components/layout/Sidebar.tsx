import { LayoutDashboard, Search, Settings, Files, Sparkles } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { label: 'Dashboard', path: '/', icon: LayoutDashboard },
  { label: 'My Documents', path: '/documents', icon: Files },
  { label: 'Search', path: '/search', icon: Search },
]

export function Sidebar() {
  return (
    <aside className="w-64 min-w-[256px] h-screen bg-[#0f172a]/70 backdrop-blur-xl border-r border-[#26324a] flex flex-col overflow-hidden">
      <div className="px-5 py-5 border-b border-[#26324a]">
        <div className="flex items-center gap-3">
          <div className="relative w-9 h-9 rounded-xl flex items-center justify-center bg-gradient-to-br from-blue-500 via-blue-600 to-indigo-600 text-white shadow-lg shadow-blue-900/40">
            <Sparkles size={16} />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#0f172a]" />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-white leading-tight tracking-tight">KnowledgePilot</p>
            <p className="text-[10px] text-blue-300/90 font-medium tracking-[0.18em] uppercase">AI Workspace</p>
          </div>
        </div>
      </div>

      <div className="px-4 pt-5 pb-2">
        <p className="px-2 text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">Workspace</p>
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
                    ? 'bg-blue-600/15 text-white border-blue-500/30 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                    : 'text-slate-400 border-transparent hover:bg-[#1a2640] hover:text-slate-100'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${isActive ? 'bg-blue-500/20 text-blue-300' : 'text-slate-400 group-hover:text-slate-200'}`}>
                    <Icon size={16} />
                  </span>
                  <span className="flex-1 font-medium">{item.label}</span>
                </>
              )}
            </NavLink>
          )
        })}
      </nav>

      <div className="mt-auto p-4 border-t border-[#26324a] space-y-3">
        <div className="rounded-xl border border-[#26324a] bg-[#121c31]/80 p-3">
          <p className="text-xs font-medium text-slate-200">Your AI knowledge hub</p>
          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">Upload documents and chat with them in real time.</p>
        </div>
        <NavLink
          to="/settings"
          className={({ isActive }) =>
            `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all duration-150 group ${
              isActive ? 'bg-blue-600/15 text-white border border-blue-500/30' : 'text-slate-400 hover:bg-[#1a2640] hover:text-white border border-transparent'
            }`
          }
        >
          <span className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 group-hover:text-slate-200">
            <Settings size={16} className="group-hover:rotate-45 transition-transform duration-300" />
          </span>
          <span className="font-medium">Settings</span>
        </NavLink>
      </div>
    </aside>
  )
}
