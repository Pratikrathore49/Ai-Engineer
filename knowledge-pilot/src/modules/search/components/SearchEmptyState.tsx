// src/modules/search/components/SearchEmptyState.tsx
import { Search } from 'lucide-react'
import { Link } from 'react-router-dom'

interface SearchEmptyStateProps {
  hasReadyDocs: boolean
}

export function SearchEmptyState({ hasReadyDocs }: SearchEmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-16 h-16 bg-surface border border-border rounded-2xl flex items-center justify-center mb-5">
        <Search size={26} className="text-text-muted" />
      </div>
      <p className="text-sm font-medium text-text-primary">Ask anything</p>
      <p className="text-xs text-text-muted mt-2 max-w-sm leading-relaxed">
        Semantic search finds relevant passages by meaning — not just keywords.
        Try "how does error handling work" or "what are the main findings".
      </p>
      {!hasReadyDocs && (
        <Link
          to="/documents"
          className="mt-5 text-xs text-brand hover:text-brand-hover border border-brand/30 hover:border-brand/60 rounded-lg px-3 py-1.5 transition-colors"
        >
          Upload a document first →
        </Link>
      )}
    </div>
  )
}
