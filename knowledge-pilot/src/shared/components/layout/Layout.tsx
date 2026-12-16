import { Outlet, useLocation } from 'react-router-dom'
import { Bot } from 'lucide-react'
import { Sidebar } from './Sidebar'
import { ChatPanel } from '@modules/chat/components/ChatPanel'
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle'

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
    // Uses semantic theme tokens (bg/text) from globals.css so light/dark works automatically.
    <div className="flex h-screen bg-app-bg text-text-primary overflow-hidden">
      <Sidebar />

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 shrink-0 border-b border-border/80 bg-surface/70 backdrop-blur-xl px-6 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-text-primary truncate">{meta.title}</p>
            <p className="text-xs text-text-muted truncate">{meta.subtitle}</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Theme toggle is placed in the global header so users can switch modes from any page. */}
            <ThemeToggle />
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-success-soft border border-success/20">
              <span className="w-1.5 h-1.5 rounded-full bg-success shadow-[0_0_0_3px_color-mix(in_srgb,var(--success)_20%,transparent)]" />
              <span className="text-[11px] font-medium text-success">System online</span>
              <Bot size={13} className="text-success/80 ml-1" />
            </div>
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
