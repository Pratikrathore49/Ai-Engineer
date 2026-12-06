import { Search, Sparkles, MessageSquareText } from 'lucide-react'

function SearchPage() {
  return (
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#16233b] border border-[#2a3a5a] text-slate-300 text-[11px] mb-3">
          <Sparkles size={12} className="text-blue-300" />
          Semantic discovery
        </div>
        <h1 className="text-2xl font-semibold text-white tracking-tight">Search</h1>
        <p className="text-slate-400 text-sm mt-1.5 max-w-2xl">
          Find the most relevant information across your uploaded documents. Semantic search UI is being wired up next.
        </p>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-4">
        <div className="flex items-center gap-3 bg-[#0f172a] border border-[#2a3a5a] rounded-xl px-4 py-3">
          <Search size={17} className="text-slate-500" />
          <input
            type="text"
            placeholder="Ask anything about your documents..."
            disabled
            className="flex-1 bg-transparent text-sm text-slate-300 placeholder-slate-500 outline-none disabled:cursor-not-allowed"
          />
          <span className="text-[11px] text-slate-500 border border-[#2a3a5a] rounded-md px-2 py-1">Coming soon</span>
        </div>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-8">
        <div className="max-w-lg mx-auto text-center">
          <div className="w-14 h-14 rounded-2xl bg-[#18243d] border border-[#2a3a5a] flex items-center justify-center mx-auto mb-4">
            <Search size={24} className="text-slate-400" />
          </div>
          <p className="text-base font-medium text-slate-100">Semantic search is on the way</p>
          <p className="text-sm text-slate-500 mt-2 leading-relaxed">
            In the meantime, use the Document Assistant panel on the right to ask questions. It already retrieves relevant chunks and returns grounded answers with sources.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-200 text-xs">
            <MessageSquareText size={14} />
            Try the chat panel for instant answers
          </div>
        </div>
      </div>
    </div>
  )
}

export default SearchPage
