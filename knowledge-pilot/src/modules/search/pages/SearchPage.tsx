// src/modules/search/pages/SearchPage.tsx
import { AlertCircle, Loader2, Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { useState } from 'react'
import { useSearch } from '../hooks/useSearch'
import { DocumentFilter } from '../components/DocumentFilter'
import { ResultList } from '../components/ResultList'
import { SearchEmptyState } from '../components/SearchEmptyState'
import { SearchInput } from '../components/SearchInput'

function SearchPage() {
  const [showOptions, setShowOptions] = useState(false)

  const {
    query,
    setQuery,
    submittedQuery,
    topK,
    setTopK,
    documentId,
    setDocumentId,
    readyDocs,
    submit,
    results,
    hasSearched,
    isSearching,
    isError,
    noResults,
  } = useSearch()

  return (
    <div className="max-w-3xl space-y-4">
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-muted border border-border text-text-secondary text-[11px] mb-3">
          <Sparkles size={12} className="text-brand" />
          Semantic discovery
        </div>
        <h1 className="text-2xl font-semibold text-text-primary tracking-tight">Search</h1>
        <p className="text-text-muted text-sm mt-1.5">
          Find information across your documents by meaning, not just keywords.
        </p>
      </div>

      {/* Search input */}
      <SearchInput
        value={query}
        isSearching={isSearching}
        onChange={setQuery}
        onSubmit={submit}
      />

      {/* Options toggle row */}
      <div className="flex items-center justify-between">
        <button
          onClick={() => setShowOptions(v => !v)}
          className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary transition-colors"
        >
          <SlidersHorizontal size={12} />
          {showOptions ? 'Hide options' : 'Search options'}
        </button>
        {hasSearched && !isSearching && (
          <p className="text-xs text-text-muted">
            {results.length} result{results.length !== 1 ? 's' : ''} for "{submittedQuery}"
          </p>
        )}
      </div>

      {/* Options panel */}
      {showOptions && (
        <DocumentFilter
          value={documentId}
          docs={readyDocs}
          topK={topK}
          onChange={setDocumentId}
          onTopKChange={setTopK}
        />
      )}

      {/* Loading */}
      {isSearching && (
        <div className="flex flex-col items-center justify-center py-20 gap-3">
          <Loader2 size={22} className="animate-spin text-brand" />
          <p className="text-sm text-text-muted">Searching your documents…</p>
        </div>
      )}

      {/* Error */}
      {isError && !isSearching && (
        <div className="flex items-center gap-2 px-4 py-3 bg-danger-soft border border-danger/20 rounded-2xl">
          <AlertCircle size={15} className="text-danger shrink-0" />
          <p className="text-sm text-danger">Search failed. Make sure your documents are indexed and try again.</p>
        </div>
      )}

      {/* No results */}
      {noResults && !isError && (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 bg-surface border border-border rounded-full flex items-center justify-center mb-4">
            <Search size={22} className="text-text-muted" />
          </div>
          <p className="text-sm font-medium text-text-primary">No results found</p>
          <p className="text-xs text-text-muted mt-1.5 max-w-xs">
            Try rephrasing your query or uploading documents that contain relevant information.
          </p>
        </div>
      )}

      {/* Results */}
      {!isSearching && results.length > 0 && (
        <ResultList results={results} />
      )}

      {/* Intro state — before any search */}
      {!hasSearched && !isSearching && (
        <SearchEmptyState hasReadyDocs={readyDocs.length > 0} />
      )}
    </div>
  )
}

export default SearchPage
