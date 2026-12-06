import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, Clock, Database, FileText, Layers, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { listDocuments } from '../lib/documents'
import { formatBytes } from '../utils/format'

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['documents', { page: 1, limit: 100 }],
    queryFn: () => listDocuments({ page: 1, limit: 100 }),
  })

  const docs = data?.items ?? []
  const total = data?.total ?? 0
  const ready = docs.filter((d) => d.status === 'ready').length
  const processing = docs.filter((d) => d.status === 'processing').length
  const totalChunks = docs.reduce((sum, d) => sum + (d.chunk_count ?? 0), 0)
  const recent = [...docs].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()).slice(0, 5)

  const stats = [
    { label: 'Total Documents', value: isLoading ? '—' : String(total), hint: 'Across your workspace', icon: FileText, accent: 'text-blue-300 bg-blue-500/10 border-blue-500/20' },
    { label: 'Ready for Chat', value: isLoading ? '—' : String(ready), hint: 'Indexed and searchable', icon: Sparkles, accent: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' },
    { label: 'Total Chunks', value: isLoading ? '—' : String(totalChunks), hint: 'Semantic knowledge units', icon: Layers, accent: 'text-violet-300 bg-violet-500/10 border-violet-500/20' },
  ]

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl border border-[#2a3a5a] bg-gradient-to-br from-[#16233b] via-[#132038] to-[#101a2f] p-6 lg:p-7">
        <div className="absolute -top-24 -right-20 w-72 h-72 rounded-full bg-blue-500/15 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 left-10 w-56 h-56 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-blue-500/10 border border-blue-400/20 text-blue-200 text-[11px] font-medium mb-3">
              <span className="w-1.5 h-1.5 rounded-full bg-blue-300" />
              Document Intelligence Workspace
            </div>
            <h1 className="text-2xl lg:text-3xl font-semibold text-white tracking-tight">Welcome to KnowledgePilot</h1>
            <p className="text-slate-400 text-sm mt-2 max-w-2xl leading-relaxed">
              Upload your documents, let the system index them, and ask grounded questions with citations. Everything you need to understand your knowledge base in one place.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/documents" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition-colors shadow-lg shadow-blue-900/30">
              Manage documents <ArrowUpRight size={15} />
            </Link>
            <Link to="/search" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#1a2742] hover:bg-[#223152] text-slate-200 text-sm font-medium border border-[#2f3f5f] transition-colors">
              Open search
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {stats.map((stat) => {
          const Icon = stat.icon
          return (
            <div key={stat.label} className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-5 hover:border-[#35507a] transition-colors">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-xs font-medium text-slate-400 uppercase tracking-[0.12em]">{stat.label}</p>
                  <p className="mt-3 text-3xl font-semibold text-white tracking-tight">{stat.value}</p>
                  <p className="mt-2 text-xs text-slate-500">{stat.hint}</p>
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
        <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 overflow-hidden">
          <div className="px-5 py-4 border-b border-[#26324a] flex items-center justify-between">
            <div>
              <h2 className="text-sm font-semibold text-white">Recent documents</h2>
              <p className="text-xs text-slate-500 mt-0.5">Latest files added to your knowledge base</p>
            </div>
            <Link to="/documents" className="text-xs text-blue-300 hover:text-blue-200 font-medium">View all</Link>
          </div>

          {isLoading ? (
            <div className="p-5 space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-12 rounded-xl bg-[#1a2640] animate-pulse" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <div className="px-6 py-14 text-center">
              <div className="w-14 h-14 rounded-2xl bg-[#1a2640] border border-[#2a3a5a] flex items-center justify-center mx-auto mb-4">
                <FileText size={22} className="text-slate-500" />
              </div>
              <p className="text-sm font-medium text-slate-200">No documents yet</p>
              <p className="text-xs text-slate-500 mt-1.5 max-w-sm mx-auto leading-relaxed">
                Upload a PDF, TXT, or MD file to start building your searchable knowledge base.
              </p>
              <Link to="/documents" className="inline-flex mt-4 items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium transition-colors">
                Upload your first document
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-[#22304a]">
              {recent.map((doc) => (
                <Link key={doc.document_id} to={`/documents/${doc.document_id}`} className="flex items-center gap-4 px-5 py-3.5 hover:bg-[#17233a] transition-colors group">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                    <FileText size={16} className="text-blue-300" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-slate-200 truncate group-hover:text-white">{doc.filename}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{formatBytes(doc.file_size_bytes)} · {formatDate(doc.created_at)}</p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className={`text-[11px] font-medium px-2 py-1 rounded-full border ${
                      doc.status === 'ready' ? 'text-emerald-300 bg-emerald-500/10 border-emerald-500/20' :
                      doc.status === 'processing' ? 'text-amber-300 bg-amber-500/10 border-amber-500/20' :
                      'text-rose-300 bg-rose-500/10 border-rose-500/20'
                    }`}>
                      {doc.status}
                    </span>
                    <ArrowUpRight size={14} className="text-slate-600 group-hover:text-slate-300" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-5">
            <h2 className="text-sm font-semibold text-white">Workspace status</h2>
            <p className="text-xs text-slate-500 mt-0.5">Quick health snapshot</p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-400"><Clock size={14} className="text-amber-300" />Processing</span>
                <span className="text-slate-200 font-medium">{isLoading ? '—' : processing}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-400"><Database size={14} className="text-blue-300" />Indexed docs</span>
                <span className="text-slate-200 font-medium">{isLoading ? '—' : ready}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="flex items-center gap-2 text-slate-400"><Search size={14} className="text-violet-300" />Search ready</span>
                <span className="text-emerald-300 font-medium">{ready > 0 ? 'Yes' : 'No'}</span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#2a3a5a] bg-gradient-to-br from-blue-600/15 to-indigo-600/10 p-5">
            <p className="text-sm font-semibold text-white">Pro tip</p>
            <p className="text-xs text-slate-300/80 mt-2 leading-relaxed">
              For the best answers, upload focused documents and use the chat panel to ask specific questions. Citations will show exactly which chunks were used.
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}

export default Dashboard
