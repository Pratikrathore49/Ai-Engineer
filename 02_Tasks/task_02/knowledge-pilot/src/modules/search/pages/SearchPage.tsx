import { Search, Sparkles, MessageSquareText } from 'lucide-react'

function SearchPage() {
  return (
    // Semantic tokens keep this page visually aligned with the selected app theme.
    <div className="space-y-5">
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-muted border border-border text-text-secondary text-[11px] mb-3">
          <Sparkles size={12} className="text-brand" />
          Semantic discovery
        </div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">Search</h1>
        <p className="text-text-muted text-sm mt-1.5 max-w-2xl">
          Find the most relevant information across your uploaded documents. Semantic search UI is being wired up next.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <div className="flex items-center gap-3 bg-app-bg-muted border border-border rounded-xl px-4 py-3">
          <Search size={17} className="text-text-muted" />
          <input
            type="text"
            placeholder="Ask anything about your documents..."
            disabled
            className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none disabled:cursor-not-allowed"
          />
          <span className="text-[11px] text-text-muted border border-border rounded-md px-2 py-1">Coming soon</span>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface/80 p-8">
        <div className="max-w-lg mx-auto text-center">
          <div className="w-14 h-14 rounded-2xl bg-surface-muted border border-border flex items-center justify-center mx-auto mb-4">
            <Search size={24} className="text-text-muted" />
          </div>
          <p className="text-base font-medium text-text-primary">Semantic search is on the way</p>
          <p className="text-sm text-text-muted mt-2 leading-relaxed">
            In the meantime, use the Document Assistant panel on the right to ask questions. It already retrieves relevant chunks and returns grounded answers with sources.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-brand-soft border border-brand/20 text-brand text-xs">
            <MessageSquareText size={14} />
            Try the chat panel for instant answers
          </div>
        </div>
      </div>
    </div>
  )
}

export default SearchPage
