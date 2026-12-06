// src/pages/SearchPage.tsx
// Working semantic search — POST /documents/search with live results.
// Shows similarity scores, chunk content, and links to source documents.

import { useMutation, useQuery } from '@tanstack/react-query'
import {
    AlertCircle,
    ChevronDown,
    ChevronUp,
    FileText,
    Loader2,
    Search,
    SlidersHorizontal,
    X,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { listDocuments, searchDocuments } from '../lib/documents'
import type { RetrievedChunk } from '../types'

// ── Similarity score bar ──────────────────────────────────────────
function ScoreBar({ score }: { score: number }) {
    const pct = Math.round(score * 100)
    const color =
        pct >= 70 ? 'bg-emerald-500' :
            pct >= 50 ? 'bg-blue-500' :
                pct >= 30 ? 'bg-amber-500' : 'bg-slate-600'

    return (
        <div className="flex items-center gap-2">
            <div className="flex-1 h-1 bg-[#334155] rounded-full overflow-hidden">
                <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
            </div>
            <span className="text-xs font-medium text-slate-400 w-8 text-right">{pct}%</span>
        </div>
    )
}

// ── Result card ───────────────────────────────────────────────────
function ResultCard({ result, rank }: { result: RetrievedChunk; rank: number }) {
    const [expanded, setExpanded] = useState(false)
    const preview = result.content.slice(0, 280)
    const isLong = result.content.length > 280

    return (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden hover:border-[#475569] transition-colors">
            {/* Card header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#334155]/60">
                {/* Rank badge */}
                <div className="w-6 h-6 bg-blue-600/20 rounded-md flex items-center justify-center shrink-0">
                    <span className="text-xs font-bold text-blue-400">#{rank}</span>
                </div>

                {/* Source info */}
                <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1.5">
                        <FileText size={12} className="text-slate-500 shrink-0" />
                        <span className="text-xs font-medium text-slate-300 truncate">
                            {result.filename}
                        </span>
                        <span className="text-xs text-slate-600 shrink-0">
                            · chunk {result.chunk_index}
                        </span>
                    </div>
                </div>

                {/* Score */}
                <div className="shrink-0 w-28">
                    <ScoreBar score={result.similarity_score} />
                </div>
            </div>

            {/* Content */}
            <div className="px-4 py-3">
                <p className="text-sm text-slate-300 leading-relaxed">
                    {expanded ? result.content : preview}
                    {!expanded && isLong && <span className="text-slate-600">…</span>}
                </p>

                <div className="flex items-center justify-between mt-2.5">
                    {isLong && (
                        <button
                            onClick={() => setExpanded((v) => !v)}
                            className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            {expanded ? <><ChevronUp size={11} /> Show less</> : <><ChevronDown size={11} /> Show more</>}
                        </button>
                    )}
                </div>
            </div>
        </div>
    )
}

// ── Main page ─────────────────────────────────────────────────────
function SearchPage() {
    const [query, setQuery] = useState('')
    const [submitted, setSubmitted] = useState('')   // what was actually searched
    const [topK, setTopK] = useState(5)
    const [filterDocId, setFilterDocId] = useState<string>('')
    const [showOptions, setShowOptions] = useState(false)

    // Document list for the filter dropdown
    const { data: docsData } = useQuery({
        queryKey: ['documents', { page: 1, limit: 100, status: 'ready' }],
        queryFn: () => listDocuments({ page: 1, limit: 100, status: 'ready' }),
    })
    const readyDocs = docsData?.items ?? []

    // Search mutation — only fires on explicit submit
    const searchMutation = useMutation({
        mutationFn: searchDocuments,
    })

    function handleSearch(e?: React.FormEvent) {
        e?.preventDefault()
        if (!query.trim()) return
        setSubmitted(query.trim())
        searchMutation.mutate({
            query: query.trim(),
            document_id: filterDocId || null,
            top_k: topK,
        })
    }

    function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
        if (e.key === 'Enter') handleSearch()
    }

    const results = searchMutation.data?.results ?? []
    const hasSearched = !!submitted
    const noResults = hasSearched && !searchMutation.isPending && results.length === 0

    return (
        <div className="max-w-3xl">

            {/* Header */}
            <div className="mb-6">
                <h1 className="text-2xl font-bold text-white tracking-tight">Search</h1>
                <p className="text-slate-400 text-sm mt-1">
                    Find information across your documents by meaning, not just keywords
                </p>
            </div>

            {/* Search input */}
            <form onSubmit={handleSearch} className="mb-3">
                <div className={`flex items-center gap-3 bg-[#1e293b] border rounded-xl px-4 py-3.5 transition-colors ${query.length > 0 ? 'border-blue-500/40' : 'border-[#334155]'
                    }`}>
                    <Search size={16} className="text-slate-500 shrink-0" />
                    <input
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Ask anything about your documents…"
                        className="flex-1 bg-transparent text-sm text-slate-200 placeholder-slate-500 outline-none"
                        autoFocus
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            className="text-slate-600 hover:text-slate-400 transition-colors"
                        >
                            <X size={14} />
                        </button>
                    )}
                    <button
                        type="submit"
                        disabled={!query.trim() || searchMutation.isPending}
                        className="flex items-center gap-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors shrink-0"
                    >
                        {searchMutation.isPending
                            ? <Loader2 size={14} className="animate-spin" />
                            : <Search size={14} />
                        }
                        Search
                    </button>
                </div>
            </form>

            {/* Options toggle */}
            <div className="flex items-center justify-between mb-6">
                <button
                    onClick={() => setShowOptions((v) => !v)}
                    className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors"
                >
                    <SlidersHorizontal size={12} />
                    {showOptions ? 'Hide options' : 'Search options'}
                </button>

                {hasSearched && !searchMutation.isPending && (
                    <p className="text-xs text-slate-500">
                        {results.length} result{results.length !== 1 ? 's' : ''} for "{submitted}"
                    </p>
                )}
            </div>

            {/* Options panel */}
            {showOptions && (
                <div className="flex items-center gap-4 mb-6 p-4 bg-[#1e293b] border border-[#334155] rounded-xl">
                    {/* Top K */}
                    <div className="flex items-center gap-2">
                        <label className="text-xs text-slate-400 shrink-0">Results:</label>
                        <select
                            value={topK}
                            onChange={(e) => setTopK(Number(e.target.value))}
                            className="bg-[#334155] text-sm text-slate-300 border-0 rounded-lg px-2.5 py-1.5 outline-none"
                        >
                            {[3, 5, 10, 15].map((n) => (
                                <option key={n} value={n}>{n}</option>
                            ))}
                        </select>
                    </div>

                    {/* Document filter */}
                    <div className="flex items-center gap-2 flex-1">
                        <label className="text-xs text-slate-400 shrink-0">Document:</label>
                        <select
                            value={filterDocId}
                            onChange={(e) => setFilterDocId(e.target.value)}
                            className="flex-1 bg-[#334155] text-sm text-slate-300 border-0 rounded-lg px-2.5 py-1.5 outline-none"
                        >
                            <option value="">All documents</option>
                            {readyDocs.map((d) => (
                                <option key={d.document_id} value={d.document_id}>
                                    {d.filename}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {/* Results */}
            {searchMutation.isPending && (
                <div className="flex flex-col items-center justify-center py-16 gap-3">
                    <Loader2 size={22} className="animate-spin text-blue-400" />
                    <p className="text-sm text-slate-400">Searching your documents…</p>
                </div>
            )}

            {searchMutation.isError && (
                <div className="flex items-center gap-2 px-4 py-3 bg-red-500/8 border border-red-500/20 rounded-xl mb-4">
                    <AlertCircle size={15} className="text-red-400 shrink-0" />
                    <p className="text-sm text-red-400">Search failed. Make sure your documents are indexed.</p>
                </div>
            )}

            {noResults && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="w-14 h-14 bg-[#1e293b] border border-[#334155] rounded-full flex items-center justify-center mb-4">
                        <Search size={22} className="text-slate-600" />
                    </div>
                    <p className="text-sm font-medium text-slate-300">No results found</p>
                    <p className="text-xs text-slate-500 mt-1.5 max-w-xs">
                        Try rephrasing your query or uploading documents that contain relevant information
                    </p>
                </div>
            )}

            {!searchMutation.isPending && results.length > 0 && (
                <div className="space-y-3">
                    {results.map((result, i) => (
                        <ResultCard key={result.chunk_id} result={result} rank={i + 1} />
                    ))}
                </div>
            )}

            {/* Empty / intro state — before any search */}
            {!hasSearched && !searchMutation.isPending && (
                <div className="flex flex-col items-center justify-center py-16 text-center">
                    <div className="w-16 h-16 bg-[#1e293b] border border-[#334155] rounded-2xl flex items-center justify-center mb-5">
                        <Search size={26} className="text-slate-500" />
                    </div>
                    <p className="text-sm font-medium text-slate-300">Ask anything</p>
                    <p className="text-xs text-slate-500 mt-2 max-w-sm leading-relaxed">
                        Semantic search finds relevant passages by meaning — not just matching keywords.
                        Try "how does error handling work" or "what are the main findings".
                    </p>

                    {readyDocs.length === 0 && (
                        <Link
                            to="/documents"
                            className="mt-5 text-xs text-blue-400 hover:text-blue-300 border border-blue-400/30 hover:border-blue-400/60 rounded-lg px-3 py-1.5 transition-colors"
                        >
                            Upload a document first →
                        </Link>
                    )}
                </div>
            )}

        </div>
    )
}

export default SearchPage
