import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Clock, Database, FileText, Layers, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listDocuments } from '@/modules/documents/services/documentService'
import { formatBytes } from '@shared/utils/format'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['documents', 1],
    queryFn: () => listDocuments(1, 100),
  })

  const docs = data?.items ?? []
  const total = data?.total ?? 0
  const ready = docs.filter((d) => d.status === 'ready').length
  const processing = docs.filter((d) => d.status === 'processing').length
  const totalChunks = docs.reduce((sum, d) => sum + (d.chunk_count ?? 0), 0)
  const recent = [...docs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)

  const stats = [
    { label: 'Total Documents', value: isLoading ? '—' : String(total), hint: 'Across your workspace', icon: FileText, accent: 'text-brand bg-brand-soft border-brand/20' },
    { label: 'Ready for Chat', value: isLoading ? '—' : String(ready), hint: 'Indexed and searchable', icon: Sparkles, accent: 'text-success bg-success-soft border-success/20' },
    { label: 'Total Chunks', value: isLoading ? '—' : String(totalChunks), hint: 'Semantic knowledge units', icon: Layers, accent: 'text-info bg-info-soft border-info/20' },
  ]

  return (
    // Theme note: this page uses semantic color tokens (surface/text/border/brand/etc.)
    // defined in styles/globals.css so dark/light mode stays consistent everywhere.
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-border bg-surface p-6 lg:p-7">
        <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-brand/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 left-10 w-56 h-56 rounded-full bg-info/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-brand-soft border border-brand/20 text-brand text-[11px] font-medium mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-brand" />
              Document Intelligence Workspace
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold text-text-primary tracking-tight">Welcome to KnowledgePilot</h1>
            <p className="text-text-muted text-sm mt-2 max-w-2xl leading-relaxed">
              Upload your documents, let the system index them, and ask grounded questions with citations. Everything you need to understand your knowledge base in one place.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/documents" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand hover:bg-brand-hover text-brand-contrast text-sm font-medium transition-colors shadow-lg shadow-brand/20">
              Manage documents <ArrowUpRight size={15} />
            </Link>
            <Link to="/search" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-surface-muted hover:bg-surface-elevated text-text-primary text-sm font-medium border border-border transition-colors">
              Open search
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="rounded-2xl border border-border bg-surface/80 p-5 hover:border-border-strong transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-text-muted uppercase tracking-[0.12em]">{stat.label}</p>
                  <p className="mt-3 text-3xl font-semibold text-text-primary tracking-tight">{stat.value}</p>
                  <p className="mt-2 text-xs text-text-muted">{stat.hint}</p>
                </div>
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${stat.accent}`}>
                  <Icon size={18} />
                </div>
              </div>
            </div>
          )
        })}
      </section>

      <section className="grid grid-cols-1 xl:grid-cols-[1.7fr_1fr] gap-4">
        <div className="rounded-2xl border border-border bg-surface/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-text-primary">Recent documents</h2>
              <p className="text-xs text-text-muted mt-0.5">Latest files added to your knowledge base</p>
            </div>
            <Link to="/documents" className="text-xs text-brand hover:text-brand-hover font-medium">View all</Link>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-3">
              {[0, 1, 2, 3].map((i) => <div key={i} className="h-12 rounded-xl bg-surface-muted animate-pulse" />)}
            </div>
          ) : recent.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="w-14 h-14 rounded-2xl bg-surface-muted border border-border flex items-center justify-center mx-auto mb-4">
                <FileText size={22} className="text-text-muted" />
              </div>
              <p className="text-sm font-medium text-text-primary">No documents yet</p>
              <p className="text-xs text-text-muted mt-1.5 max-w-sm mx-auto leading-relaxed">Upload a PDF, TXT, or MD file to start building your searchable knowledge base.</p>
              <Link to="/documents" className="inline-flex mt-4 items-center gap-2 px-4 py-2 rounded-lg bg-brand hover:bg-brand-hover text-brand-contrast text-xs font-medium transition-colors">Upload your first document</Link>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recent.map((doc) => (
                <Link key={doc.document_id} to={`/documents/${doc.document_id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-surface-muted/70 transition-colors group">
                  <div className="w-9 h-9 rounded-lg bg-brand-soft border border-brand/20 flex items-center justify-center shrink-0">
                    <FileText size={16} className="text-brand" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-text-primary truncate">{doc.filename}</p>
                    <p className="text-[11px] text-text-muted mt-0.5">{formatBytes(doc.file_size_bytes)} · {formatDate(doc.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-[11px] font-medium px-2 py-1 rounded-full border ${
                      doc.status === 'ready' ? 'text-success bg-success-soft border-success/20' :
                      doc.status === 'processing' ? 'text-warning bg-warning-soft border-warning/20' :
                      'text-danger bg-danger-soft border-danger/20'
                    }`}>{doc.status}</span>
                    <ArrowUpRight size={14} className="text-text-muted group-hover:text-brand" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-border bg-surface/80 p-5">
            <h2 className="text-sm font-semibold text-text-primary">Workspace status</h2>
            <p className="text-xs text-text-muted mt-0.5">Quick health snapshot</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-text-muted"><Clock size={14} className="text-warning" />Processing</span><span className="text-text-primary font-medium">{isLoading ? '—' : processing}</span></div>
              <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-text-muted"><Database size={14} className="text-brand" />Indexed docs</span><span className="text-text-primary font-medium">{isLoading ? '—' : ready}</span></div>
              <div className="flex items-center justify-between text-sm"><span className="flex items-center gap-2 text-text-muted"><Search size={14} className="text-info" />Search ready</span><span className="text-success font-medium">{ready > 0 ? 'Yes' : 'No'}</span></div>
            </div>
          </div>
          <div className="rounded-2xl border border-brand/20 bg-brand-soft p-5">
            <p className="text-sm font-semibold text-text-primary">Pro tip</p>
            <p className="text-xs text-text-muted mt-2 leading-relaxed">For the best answers, upload focused documents and use the chat panel to ask specific questions. Citations will show exactly which chunks were used.</p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
