// src/components/Sidebar.tsx
// Left navigation — logo, nav links with live document count badge,
// and settings at the bottom.

import { useQuery } from '@tanstack/react-query'
import { Files, LayoutDashboard, Search, Settings } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { listDocuments } from '../lib/documents'

// ── Nav items definition ───────────────────────────────────────────
// Badge is only shown on the Documents link (live count from API)
const NAV_ITEMS = [
    { label: 'Dashboard', path: '/', icon: LayoutDashboard, badge: false },
    { label: 'My Documents', path: '/documents', icon: Files, badge: true },
    { label: 'Search', path: '/search', icon: Search, badge: false },
]

function Sidebar() {
    // Fetch total document count for the badge on the Documents link.
    // We fetch page=1 limit=1 — we only need the total, not the items.
    const { data } = useQuery({
        queryKey: ['documents', { page: 1, limit: 1 }],
        queryFn: () => listDocuments({ page: 1, limit: 1 }),
        // Refetch every 10s so the badge stays fresh without hammering the API
        refetchInterval: 10_000,
    })
    const docCount = data?.total ?? null

    return (
        <aside className="
      w-60 min-w-[240px] h-screen
      bg-[#1e293b] border-r border-[#334155]
      flex flex-col overflow-hidden
    ">

            {/* ── Logo ───────────────────────────────────────────────── */}
            <div className="px-5 py-5 border-b border-[#334155]">
                <div className="flex items-center gap-2.5">
                    {/* Brand icon — gradient square with K */}
                    <div className="
            w-8 h-8 rounded-lg flex items-center justify-center
            bg-gradient-to-br from-blue-500 to-blue-700
            text-sm font-bold text-white shrink-0 shadow-lg shadow-blue-900/40
          ">
                        K
                    </div>
                    <div>
                        <p className="text-sm font-semibold text-white leading-tight tracking-tight">
                            KnowledgePilot
                        </p>
                        <p className="text-[10px] text-blue-400 font-medium tracking-widest uppercase">
                            AI
                        </p>
                    </div>
                </div>
            </div>

            {/* ── Navigation links ───────────────────────────────────── */}
            <nav className="flex-1 px-3 py-4 space-y-0.5">
                {NAV_ITEMS.map((item) => {
                    const Icon = item.icon
                    return (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            // 'end' on "/" prevents it matching /documents, /search etc.
                            end={item.path === '/'}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm
                 transition-all duration-150 group
                 ${isActive
                                    ? 'bg-blue-600 text-white font-medium shadow-sm shadow-blue-900/40'
                                    : 'text-slate-400 hover:bg-[#334155]/70 hover:text-white'
                                }`
                            }
                        >
                            {({ isActive }) => (
                                <>
                                    <Icon
                                        size={16}
                                        className={`shrink-0 transition-transform duration-150 ${isActive ? '' : 'group-hover:scale-110'
                                            }`}
                                    />
                                    <span className="flex-1">{item.label}</span>

                                    {/* Live document count badge */}
                                    {item.badge && docCount !== null && docCount > 0 && (
                                        <span className={`
                      text-[10px] font-semibold px-1.5 py-0.5 rounded-full min-w-[18px] text-center
                      ${isActive
                                                ? 'bg-white/20 text-white'
                                                : 'bg-[#334155] text-slate-400 group-hover:bg-[#475569]'
                                            }
                    `}>
                                            {docCount > 99 ? '99+' : docCount}
                                        </span>
                                    )}
                                </>
                            )}
                        </NavLink>
                    )
                })}
            </nav>

            {/* ── Divider + Settings ─────────────────────────────────── */}
            <div className="px-3 pb-4 border-t border-[#334155] pt-3">
                <NavLink
                    to="/settings"
                    className={({ isActive }) =>
                        `flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm
             transition-all duration-150 group
             ${isActive
                            ? 'bg-blue-600 text-white font-medium'
                            : 'text-slate-400 hover:bg-[#334155]/70 hover:text-white'
                        }`
                    }
                >
                    <Settings size={16} className="shrink-0 group-hover:rotate-45 transition-transform duration-300" />
                    <span>Settings</span>
                </NavLink>
            </div>

        </aside>
    )
}

export default Sidebar
