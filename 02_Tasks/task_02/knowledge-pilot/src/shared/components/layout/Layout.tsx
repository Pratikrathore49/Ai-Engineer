import { Outlet, useLocation } from 'react-router-dom'
import { Bot } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { ChatPanel } from '@modules/chat/components/ChatPanel'

const PAGE_META: Record<string, { title: string; subtitle: string }> = {
  '/': { title: 'Dashboard', subtitle: 'Monitor your knowledge base at a glance' },
  '/documents': { title: 'Documents', subtitle: 'Upload, track, and manage your sources' },
  '/search': { title: 'Search', subtitle: 'Find answers across your documents' },
}

export function Layout() {
  const location = useLocation()
  const meta = PAGE_META[location.pathname] ?? {
    title: 'Document Details',
    subtitle: 'Review document information and extracted content',
  }

  return (
    <div className="flex h-screen bg-transparent text-slate-100 overflow-hidden">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 border-b border-[#26324a]/80 bg-[#0f172a]/60 backdrop-blur-xl px-6 flex items-center justify-between">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-white truncate">{meta.title}</p>
            <p className="text-xs text-slate-400 truncate">{meta.subtitle}</p>
          </div>
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_0_3px_rgba(52,211,153,0.12)]" />
            <span className="text-[11px] font-medium text-emerald-300">System online</span>
            <Bot size={13} className="text-emerald-300/80 ml-1" />
          </div>
        </header>

        <main className="flex-1 min-h-0 overflow-y-auto">
          <div className="px-6 py-6 lg:px-8 max-w-[1600px] mx-auto w-full">
            <Outlet />
          </div>
        </main>
      </div>

      <ChatPanel />
    </div>
  )
}
