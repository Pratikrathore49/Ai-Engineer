// src/pages/DocumentList.tsx
// Full document management page — upload, filter by status/type,
// pagination, per-row delete with inline confirmation.
// Polling: list refetches every 8s; individual processing rows poll every 2s.

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
    AlertCircle,
    CheckCircle2,
    ChevronLeft,
    ChevronRight,
    FileText,
    Filter,
    Layers,
    Loader2,
    Trash2,
    Upload,
    X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteDocument, getDocument, listDocuments, uploadDocument } from '../lib/documents'
import type { Document, DocumentListParams } from '../types'
import { formatBytes } from '../utils/format'

// ── Status badge ───────────────────────────────────────────────────
function StatusBadge({ status }: { status: Document['status'] }) {
    const cfg = {
        ready: { Icon: CheckCircle2, label: 'Ready', cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
        processing: { Icon: Loader2, label: 'Processing', cls: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
        failed: { Icon: AlertCircle, label: 'Failed', cls: 'text-red-400 bg-red-400/10 border-red-400/20' },
    }
    const { Icon, label, cls } = cfg[status]
    return (
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-xs font-medium ${cls}`}>
            <Icon size={10} className={status === 'processing' ? 'animate-spin' : ''} />
            {label}
        </span>
    )
}

// ── File type chip ─────────────────────────────────────────────────
function TypeChip({ type }: { type: string }) {
    const cls: Record<string, string> = {
        pdf: 'text-red-400 bg-red-400/10',
        txt: 'text-slate-400 bg-slate-400/10',
        md: 'text-purple-400 bg-purple-400/10',
    }
    return (
        <span className={`text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded ${cls[type] ?? 'text-slate-400 bg-slate-400/10'}`}>
            {type}
        </span>
    )
}

// ── Document row — polls while processing ─────────────────────────
function DocumentRow({ doc, onDelete }: { doc: Document; onDelete: (id: string) => void }) {
    const queryClient = useQueryClient()
    const [confirmDelete, setConfirmDelete] = useState(false)

    // Per-row polling — only while this document is still processing.
    // When status changes, invalidate the list so the badge updates.
    useQuery({
        queryKey: ['document', doc.document_id],
        queryFn: () => getDocument(doc.document_id),
        enabled: doc.status === 'processing',
        refetchInterval: 2000,
        select: (fresh) => {
            if (fresh.status !== 'processing') {
                queryClient.invalidateQueries({ queryKey: ['documents'] })
            }
            return fresh
        },
    })

    return (
        <div className="flex items-center gap-3 px-4 py-3.5 hover:bg-[#334155]/20 transition-colors group rounded-lg">
            {/* Icon */}
            <div className="w-9 h-9 bg-[#334155]/60 rounded-lg flex items-center justify-center shrink-0">
                <FileText size={16} className="text-slate-400" />
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <TypeChip type={doc.file_type} />
                    <p className="text-sm font-medium text-slate-200 truncate">{doc.filename}</p>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span>{formatBytes(doc.file_size_bytes)}</span>
                    {doc.chunk_count !== undefined && doc.chunk_count > 0 && (
                        <span className="flex items-center gap-1"><Layers size={10} />{doc.chunk_count} chunks</span>
                    )}
                </div>
            </div>

            {/* Status */}
            <StatusBadge status={doc.status} />

            {/* Actions — appear on row hover */}
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                {doc.status === 'ready' && (
                    <Link
                        to={`/documents/${doc.document_id}`}
                        className="text-xs text-blue-400 hover:text-blue-300 px-2.5 py-1 border border-blue-400/30 hover:border-blue-400/60 rounded-md transition-colors"
                    >
                        View
                    </Link>
                )}

                {!confirmDelete ? (
                    <button
                        onClick={() => setConfirmDelete(true)}
                        className="p-1.5 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-md transition-colors"
                    >
                        <Trash2 size={13} />
                    </button>
                ) : (
                    // Inline delete confirmation — no modal needed for a simple action
                    <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-md px-2 py-1">
                        <span className="text-xs text-red-400">Delete?</span>
                        <button onClick={() => { onDelete(doc.document_id); setConfirmDelete(false) }} className="text-xs text-red-400 font-semibold hover:text-red-300">Yes</button>
                        <button onClick={() => setConfirmDelete(false)} className="text-slate-500 hover:text-slate-300"><X size={12} /></button>
                    </div>
                )}
            </div>
        </div>
    )
}

// ── Pagination bar ─────────────────────────────────────────────────
function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (p: number) => void }) {
    if (totalPages <= 1) return null
    return (
        <div className="flex items-center justify-between px-4 py-3 border-t border-[#334155]">
            <span className="text-xs text-slate-500">Page {page} of {totalPages}</span>
            <div className="flex items-center gap-1">
                <button onClick={() => onChange(page - 1)} disabled={page === 1} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#334155] disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <ChevronLeft size={15} />
                </button>
                <button onClick={() => onChange(page + 1)} disabled={page === totalPages} className="p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-[#334155] disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                    <ChevronRight size={15} />
                </button>
            </div>
        </div>
    )
}

// ── Main page ──────────────────────────────────────────────────────
function DocumentList() {
    const fileInputRef = useRef<HTMLInputElement>(null)
    const queryClient = useQueryClient()

    const [params, setParams] = useState<DocumentListParams>({ page: 1, limit: 10 })
    const [showFilters, setShowFilters] = useState(false)

    const { data, isLoading } = useQuery({
        queryKey: ['documents', params],
        queryFn: () => listDocuments(params),
        refetchInterval: 8000,
    })

    const documents = data?.items ?? []
    const totalPages = data?.total_pages ?? 1
    const total = data?.total ?? 0

    const uploadMutation = useMutation({
        mutationFn: uploadDocument,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
    })

    const deleteMutation = useMutation({
        mutationFn: deleteDocument,
        onSuccess: () => queryClient.invalidateQueries({ queryKey: ['documents'] }),
    })

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const file = e.target.files?.[0]
        if (!file) return
        uploadMutation.mutate(file)
        e.target.value = ''
    }

    function setFilter(key: keyof DocumentListParams, value: string | undefined) {
        setParams((p) => ({ ...p, [key]: value || undefined, page: 1 }))
    }

    const hasActiveFilters = !!(params.status || params.file_type)

    return (
        <div className="max-w-4xl">

            {/* Header row */}
            <div className="flex items-center justify-between mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-white tracking-tight">My Documents</h1>
                    <p className="text-slate-400 text-sm mt-1">
                        {total > 0 ? `${total} document${total === 1 ? '' : 's'} in your knowledge base` : 'Build your knowledge base by uploading files'}
                    </p>
                </div>

                <div className="flex items-center gap-2">
                    {/* Filter toggle */}
                    <button
                        onClick={() => setShowFilters((v) => !v)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm transition-colors border ${showFilters || hasActiveFilters
                                ? 'bg-blue-600/15 text-blue-400 border-blue-600/30'
                                : 'text-slate-400 border-[#334155] hover:border-slate-500 hover:text-white'
                            }`}
                    >
                        <Filter size={14} />
                        Filter
                        {hasActiveFilters && <span className="w-1.5 h-1.5 bg-blue-400 rounded-full" />}
                    </button>

                    {/* Upload */}
                    <button
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploadMutation.isPending}
                        className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg transition-colors"
                    >
                        {uploadMutation.isPending ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                        {uploadMutation.isPending ? 'Uploading…' : 'Upload'}
                    </button>
                </div>

                <input ref={fileInputRef} type="file" accept=".pdf,.txt,.md" className="hidden" onChange={handleFileChange} />
            </div>

            {/* Filter bar */}
            {showFilters && (
                <div className="flex items-center gap-3 mb-4 p-3 bg-[#1e293b] border border-[#334155] rounded-xl">
                    <span className="text-xs text-slate-400 font-medium shrink-0">Filter by:</span>
                    <select value={params.status ?? ''} onChange={(e) => setFilter('status', e.target.value)} className="bg-[#334155] text-sm text-slate-300 border-0 rounded-lg px-3 py-1.5 outline-none cursor-pointer">
                        <option value="">All statuses</option>
                        <option value="ready">Ready</option>
                        <option value="processing">Processing</option>
                        <option value="failed">Failed</option>
                    </select>
                    <select value={params.file_type ?? ''} onChange={(e) => setFilter('file_type', e.target.value)} className="bg-[#334155] text-sm text-slate-300 border-0 rounded-lg px-3 py-1.5 outline-none cursor-pointer">
                        <option value="">All types</option>
                        <option value="pdf">PDF</option>
                        <option value="txt">TXT</option>
                        <option value="md">Markdown</option>
                    </select>
                    {hasActiveFilters && (
                        <button onClick={() => setParams({ page: 1, limit: 10 })} className="flex items-center gap-1 text-xs text-slate-400 hover:text-white transition-colors ml-auto">
                            <X size={12} /> Clear
                        </button>
                    )}
                </div>
            )}

            {/* Upload error */}
            {uploadMutation.isError && (
                <div className="flex items-start gap-2 px-4 py-3 mb-4 bg-red-500/8 border border-red-500/20 rounded-xl">
                    <AlertCircle size={15} className="text-red-400 shrink-0 mt-0.5" />
                    <p className="text-sm text-red-400">Upload failed — file must be PDF, TXT, or MD and under 10 MB.</p>
                </div>
            )}

            {/* List card */}
            <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
                {isLoading && (
                    <div className="flex items-center justify-center py-16">
                        <Loader2 size={22} className="animate-spin text-blue-400" />
                    </div>
                )}

                {!isLoading && documents.length === 0 && (
                    <div className="flex flex-col items-center justify-center py-16 text-center">
                        <div className="w-14 h-14 bg-[#334155]/60 rounded-full flex items-center justify-center mb-4">
                            <FileText size={22} className="text-slate-500" />
                        </div>
                        <p className="text-sm font-medium text-slate-300">
                            {hasActiveFilters ? 'No documents match the filters' : 'No documents yet'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1.5">
                            {hasActiveFilters ? 'Try clearing the filters' : 'Click Upload to add your first document'}
                        </p>
                    </div>
                )}

                {!isLoading && documents.length > 0 && (
                    <div className="px-2 py-2 divide-y divide-[#334155]/30">
                        {documents.map((doc) => (
                            <DocumentRow key={doc.document_id} doc={doc} onDelete={(id) => deleteMutation.mutate(id)} />
                        ))}
                    </div>
                )}

                <Pagination page={params.page ?? 1} totalPages={totalPages} onChange={(p) => setParams((prev) => ({ ...prev, page: p }))} />
            </div>

            <p className="text-xs text-slate-600 mt-3 text-center">
                Supported: PDF · TXT · MD &nbsp;·&nbsp; Max 10 MB per file
            </p>
        </div>
    )
}

export default DocumentList
