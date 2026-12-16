// src/pages/DocumentDetail.tsx
// Full document detail view — metadata, chunk viewer, delete action.
// Uses: GET /documents/:id  and  GET /documents/:id/chunks

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
    AlertCircle,
    ArrowLeft,
    CheckCircle2,
    ChevronDown,
    ChevronUp,
    Clock,
    FileText,
    Hash,
    Layers,
    Loader2,
    Trash2,
} from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { deleteDocument, getDocument, getDocumentChunks } from '../lib/documents'
import { formatBytes } from '../utils/format'
import type { ChunkItem } from '../types'

// ── Chunk card — expandable content preview ───────────────────────
function ChunkCard({ chunk }: { chunk: ChunkItem }) {
    const [expanded, setExpanded] = useState(false)
    // Show first 200 chars collapsed, full content expanded
    const preview = chunk.content.slice(0, 220)
    const isLong = chunk.content.length > 220

    return (
        <div className="bg-[#0f172a] border border-[#334155]/60 rounded-xl overflow-hidden">
            {/* Chunk header */}
            <div className="flex items-center gap-3 px-4 py-3 border-b border-[#334155]/40">
                <div className="w-7 h-7 bg-blue-600/15 rounded-lg flex items-center justify-center shrink-0">
                    <Hash size={12} className="text-blue-400" />
                </div>
                <span className="text-xs font-semibold text-slate-300">
                    Chunk {chunk.chunk_index}
                </span>
                {chunk.token_count && (
                    <span className="ml-auto text-xs text-slate-500">
                        ~{chunk.token_count} tokens
                    </span>
                )}
            </div>

            {/* Content */}
            <div className="px-4 py-3">
                <p className="text-xs text-slate-400 leading-relaxed whitespace-pre-wrap font-mono">
                    {expanded ? chunk.content : preview}
                    {!expanded && isLong && <span className="text-slate-600">…</span>}
                </p>

                {isLong && (
                    <button
                        onClick={() => setExpanded((v) => !v)}
                        className="flex items-center gap-1 mt-2 text-xs text-blue-400 hover:text-blue-300 transition-colors"
                    >
                        {expanded ? <><ChevronUp size={12} /> Show less</> : <><ChevronDown size={12} /> Show more</>}
                    </button>
                )}
            </div>
        </div>
    )
}

// ── Main page ──────────────────────────────────────────────────────
function DocumentDetail() {
    const { id } = useParams<{ id: string }>()
    const navigate = useNavigate()
    const queryClient = useQueryClient()
    const [confirmDelete, setConfirmDelete] = useState(false)

    const { data: doc, isLoading: docLoading, isError } = useQuery({
        queryKey: ['document', id],
        queryFn: () => getDocument(id!),
        enabled: !!id,
    })

    // Chunks — only fetch when document is ready
    const { data: chunks, isLoading: chunksLoading } = useQuery({
        queryKey: ['chunks', id],
        queryFn: () => getDocumentChunks(id!),
        enabled: !!id && doc?.status === 'ready',
    })

    const deleteMutation = useMutation({
        mutationFn: () => deleteDocument(id!),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['documents'] })
            navigate('/documents')
        },
    })

    // ── Loading state ──────────────────────────────────────────────
    if (docLoading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 size={24} className="animate-spin text-blue-400" />
            </div>
        )
    }

    // ── Error / not found ──────────────────────────────────────────
    if (isError || !doc) {
        return (
            <div className="flex flex-col items-center justify-center h-64 text-center">
                <AlertCircle size={28} className="text-red-400 mb-3" />
                <p className="text-sm font-medium text-slate-300">Document not found</p>
                <Link to="/documents" className="mt-3 text-xs text-blue-400 hover:text-blue-300">
                    ← Back to documents
                </Link>
            </div>
        )
    }

    const statusConfig = {
        ready: { icon: CheckCircle2, text: 'Ready', cls: 'text-emerald-400 bg-emerald-400/10 border-emerald-400/20' },
        processing: { icon: Loader2, text: 'Processing', cls: 'text-amber-400 bg-amber-400/10 border-amber-400/20' },
        failed: { icon: AlertCircle, text: 'Failed', cls: 'text-red-400 bg-red-400/10 border-red-400/20' },
    }
    const { icon: StatusIcon, text: statusText, cls: statusCls } = statusConfig[doc.status]

    return (
        <div className="max-w-4xl">

            {/* Back + title row */}
            <div className="flex items-start justify-between mb-6">
                <div>
                    <Link
                        to="/documents"
                        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition-colors mb-3"
                    >
                        <ArrowLeft size={13} /> Back to documents
                    </Link>
                    <h1 className="text-2xl font-bold text-white tracking-tight break-all">
                        {doc.filename}
                    </h1>
                </div>

                {/* Delete action */}
                <div className="shrink-0 ml-4">
                    {!confirmDelete ? (
                        <button
                            onClick={() => setConfirmDelete(true)}
                            className="flex items-center gap-2 px-3 py-2 text-sm text-slate-400 hover:text-red-400 hover:bg-red-400/10 border border-[#334155] hover:border-red-400/30 rounded-lg transition-colors"
                        >
                            <Trash2 size={14} /> Delete
                        </button>
                    ) : (
                        <div className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                            <span className="text-sm text-red-400">Delete permanently?</span>
                            <button
                                onClick={() => deleteMutation.mutate()}
                                disabled={deleteMutation.isPending}
                                className="text-sm font-semibold text-red-400 hover:text-red-300"
                            >
                                {deleteMutation.isPending ? <Loader2 size={14} className="animate-spin" /> : 'Yes'}
                            </button>
                            <button
                                onClick={() => setConfirmDelete(false)}
                                className="text-xs text-slate-500 hover:text-white"
                            >
                                Cancel
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Metadata card */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                {[
                    { label: 'File type', value: doc.file_type.toUpperCase(), icon: FileText },
                    { label: 'File size', value: formatBytes(doc.file_size_bytes), icon: FileText },
                    { label: 'Chunks', value: doc.chunk_count ?? '—', icon: Layers },
                    { label: 'Status', value: statusText, icon: StatusIcon, extraCls: statusCls },
                ].map((item) => {
                    const Icon = item.icon
                    return (
                        <div key={item.label} className="bg-[#1e293b] border border-[#334155] rounded-xl px-4 py-4">
                            <p className="text-xs text-slate-500 mb-1">{item.label}</p>
                            <div className={`flex items-center gap-1.5 text-sm font-semibold ${item.extraCls ? '' : 'text-white'}`}>
                                {item.extraCls
                                    ? <span className={`flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-xs font-medium ${item.extraCls}`}><Icon size={11} className={item.extraCls.split(' ')[0]} />{item.value}</span>
                                    : <span className="text-white">{item.value}</span>
                                }
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Uploaded time */}
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-6">
                <Clock size={12} />
                Uploaded {new Date(doc.created_at).toLocaleString()}
            </div>

            {/* Chunks section */}
            <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
                <div className="flex items-center gap-2 px-5 py-4 border-b border-[#334155]">
                    <Layers size={15} className="text-slate-400" />
                    <h2 className="text-sm font-semibold text-white">
                        Text Chunks
                    </h2>
                    {chunks && (
                        <span className="ml-auto text-xs text-slate-500">
                            {chunks.length} chunk{chunks.length !== 1 ? 's' : ''}
                        </span>
                    )}
                </div>

                <div className="p-4">
                    {doc.status === 'processing' && (
                        <div className="flex items-center gap-3 py-8 justify-center text-center">
                            <div className="flex flex-col items-center gap-2">
                                <Loader2 size={20} className="animate-spin text-amber-400" />
                                <p className="text-sm text-slate-400">Document is still being indexed…</p>
                                <p className="text-xs text-slate-500">Chunks will appear here when processing completes</p>
                            </div>
                        </div>
                    )}

                    {doc.status === 'failed' && (
                        <div className="flex flex-col items-center gap-2 py-8 text-center">
                            <AlertCircle size={20} className="text-red-400" />
                            <p className="text-sm text-slate-400">Indexing failed for this document</p>
                        </div>
                    )}

                    {doc.status === 'ready' && chunksLoading && (
                        <div className="flex justify-center py-8">
                            <Loader2 size={20} className="animate-spin text-blue-400" />
                        </div>
                    )}

                    {doc.status === 'ready' && !chunksLoading && chunks && chunks.length === 0 && (
                        <div className="flex flex-col items-center gap-2 py-8 text-center">
                            <Layers size={20} className="text-slate-600" />
                            <p className="text-sm text-slate-500">No chunks found</p>
                        </div>
                    )}

                    {doc.status === 'ready' && !chunksLoading && chunks && chunks.length > 0 && (
                        <div className="space-y-3">
                            {chunks.map((chunk) => (
                                <ChunkCard key={chunk.chunk_id} chunk={chunk} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

        </div>
    )
}

export default DocumentDetail
