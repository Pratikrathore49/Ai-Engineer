// src/pages/Dashboard.tsx
// Real dashboard — pulls live stats from GET /documents and shows
// recent documents, status breakdown, and quick-action cards.

import { useQuery } from '@tanstack/react-query'
import {
    AlertCircle,
    CheckCircle2,
    Clock,
    FileText,
    Layers,
    Plus,
    Search,
    TrendingUp,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import { listDocuments } from '../lib/documents'
import { formatBytes } from '../utils/format'
import type { Document } from '../types'

// ── Status badge (reusable, same style as DocumentList) ───────────
function StatusDot({ status }: { status: Document['status'] }) {
    if (status === 'ready')
        return <span className="flex items-center gap-1 text-xs text-emerald-400"><CheckCircle2 size={11} />Ready</span>
    if (status === 'processing')
        return <span className="flex items-center gap-1 text-xs text-amber-400"><Clock size={11} />Processing</span>
    return <span className="flex items-center gap-1 text-xs text-red-400"><AlertCircle size={11} />Failed</span>
}

// ── File type badge ───────────────────────────────────────────────
function TypeBadge({ type }: { type: string }) {
    const colors: Record<string, string> = {
        pdf: 'bg-red-500/15 text-red-400',
        txt: 'bg-slate-500/15 text-slate-400',
        md: 'bg-purple-500/15 text-purple-400',
    }
    return (
        <span className={`text-[10px] font-medium uppercase tracking-wide px-1.5 py-0.5 rounded ${colors[type] ?? 'bg-slate-700 text-slate-400'}`}>
            {type}
        </span>
    )
}

// ── Stat card ─────────────────────────────────────────────────────
interface StatCardProps {
    label: string
    value: string | number
    sub?: string
    icon: React.ElementType
    iconColor: string
    bgColor: string
}

function StatCard({ label, value, sub, icon: Icon, iconColor, bgColor }: StatCardProps) {
    return (
        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-5 flex items-start gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${bgColor}`}>
                <Icon size={18} className={iconColor} />
            </div>
            <div className="min-w-0">
                <p className="text-xs text-slate-400 font-medium">{label}</p>
                <p className="text-2xl font-bold text-white mt-0.5">{value}</p>
                {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
            </div>
        </div>
    )
}

// ── Main page ─────────────────────────────────────────────────────
function Dashboard() {
    // Fetch a large page so we can compute stats across all documents
    const { data, isLoading } = useQuery({
        queryKey: ['documents', { page: 1, limit: 100 }],
        queryFn: () => listDocuments({ page: 1, limit: 100 }),
    })

    const documents = data?.items ?? []
    const total = data?.total ?? 0
    const ready = documents.filter((d) => d.status === 'ready').length
    const processing = documents.filter((d) => d.status === 'processing').length
    const failed = documents.filter((d) => d.status === 'failed').length
    const totalChunks = documents.reduce((acc, d) => acc + (d.chunk_count ?? 0), 0)

    // Most recent 5 documents for the activity list
    const recent = documents.slice(0, 5)

    return (
        <div className="max-w-5xl">

            {/* Page heading */}
            <div className="mb-7">
                <h1 className="text-2xl font-bold text-white tracking-tight">Dashboard</h1>
                <p className="text-slate-400 text-sm mt-1">
                    Your document intelligence overview
                </p>
            </div>

            {/* Stat row */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                <StatCard
                    label="Total Documents"
                    value={isLoading ? '—' : total}
                    sub={`${ready} ready`}
                    icon={FileText}
                    iconColor="text-blue-400"
                    bgColor="bg-blue-500/10"
                />
                <StatCard
                    label="Total Chunks"
                    value={isLoading ? '—' : totalChunks.toLocaleString()}
                    sub="indexed vectors"
                    icon={Layers}
                    iconColor="text-purple-400"
                    bgColor="bg-purple-500/10"
                />
                <StatCard
                    label="Processing"
                    value={isLoading ? '—' : processing}
                    sub="in progress"
                    icon={Clock}
                    iconColor="text-amber-400"
                    bgColor="bg-amber-500/10"
                />
                <StatCard
                    label="Failed"
                    value={isLoading ? '—' : failed}
                    sub={failed > 0 ? 'needs attention' : 'all clear'}
                    icon={AlertCircle}
                    iconColor={failed > 0 ? 'text-red-400' : 'text-emerald-400'}
                    bgColor={failed > 0 ? 'bg-red-500/10' : 'bg-emerald-500/10'}
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* Recent documents */}
                <div className="lg:col-span-2 bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
                    <div className="flex items-center justify-between px-5 py-4 border-b border-[#334155]">
                        <div className="flex items-center gap-2">
                            <TrendingUp size={15} className="text-slate-400" />
                            <h2 className="text-sm font-semibold text-white">Recent Documents</h2>
                        </div>
                        <Link
                            to="/documents"
                            className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
                        >
                            View all →
                        </Link>
                    </div>

                    {isLoading && (
                        <div className="px-5 py-10 flex justify-center">
                            <div className="w-5 h-5 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                        </div>
                    )}

                    {!isLoading && recent.length === 0 && (
                        <div className="px-5 py-10 text-center">
                            <FileText size={28} className="text-slate-700 mx-auto mb-2" />
                            <p className="text-sm text-slate-500">No documents yet</p>
                            <p className="text-xs text-slate-600 mt-1">Upload a file to get started</p>
                        </div>
                    )}

                    {!isLoading && recent.length > 0 && (
                        <div className="divide-y divide-[#334155]/40">
                            {recent.map((doc) => (
                                <Link
                                    key={doc.document_id}
                                    to={`/documents/${doc.document_id}`}
                                    className="flex items-center gap-3 px-5 py-3.5 hover:bg-[#334155]/30 transition-colors group"
                                >
                                    {/* File type icon area */}
                                    <div className="w-8 h-8 bg-[#334155] rounded-lg flex items-center justify-center shrink-0">
                                        <FileText size={14} className="text-slate-400" />
                                    </div>

                                    {/* Info */}
                                    <div className="flex-1 min-w-0">
                                        <p className="text-sm text-slate-200 truncate group-hover:text-white transition-colors">
                                            {doc.filename}
                                        </p>
                                        <p className="text-xs text-slate-500 mt-0.5">
                                            {formatBytes(doc.file_size_bytes)}
                                            {doc.chunk_count ? ` · ${doc.chunk_count} chunks` : ''}
                                        </p>
                                    </div>

                                    {/* Right side */}
                                    <div className="flex items-center gap-2 shrink-0">
                                        <TypeBadge type={doc.file_type} />
                                        <StatusDot status={doc.status} />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </div>

                {/* Quick actions */}
                <div className="flex flex-col gap-3">
                    <div className="bg-[#1e293b] border border-[#334155] rounded-xl overflow-hidden">
                        <div className="px-5 py-4 border-b border-[#334155]">
                            <h2 className="text-sm font-semibold text-white">Quick Actions</h2>
                        </div>
                        <div className="p-3 flex flex-col gap-2">
                            <Link
                                to="/documents"
                                className="flex items-center gap-3 px-3 py-3 rounded-lg bg-blue-600/10 hover:bg-blue-600/20 border border-blue-600/20 hover:border-blue-600/40 transition-all group"
                            >
                                <div className="w-8 h-8 bg-blue-600/20 rounded-lg flex items-center justify-center">
                                    <Plus size={15} className="text-blue-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-white">Upload Document</p>
                                    <p className="text-xs text-slate-400">PDF, TXT, MD</p>
                                </div>
                            </Link>

                            <Link
                                to="/search"
                                className="flex items-center gap-3 px-3 py-3 rounded-lg bg-purple-600/10 hover:bg-purple-600/20 border border-purple-600/20 hover:border-purple-600/40 transition-all"
                            >
                                <div className="w-8 h-8 bg-purple-600/20 rounded-lg flex items-center justify-center">
                                    <Search size={15} className="text-purple-400" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-white">Semantic Search</p>
                                    <p className="text-xs text-slate-400">Search by meaning</p>
                                </div>
                            </Link>
                        </div>
                    </div>

                    {/* Status breakdown */}
                    {!isLoading && total > 0 && (
                        <div className="bg-[#1e293b] border border-[#334155] rounded-xl p-4">
                            <h3 className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3">
                                Status Breakdown
                            </h3>
                            <div className="space-y-2.5">
                                {[
                                    { label: 'Ready', count: ready, color: 'bg-emerald-500', textColor: 'text-emerald-400' },
                                    { label: 'Processing', count: processing, color: 'bg-amber-500', textColor: 'text-amber-400' },
                                    { label: 'Failed', count: failed, color: 'bg-red-500', textColor: 'text-red-400' },
                                ].map((item) => (
                                    <div key={item.label} className="flex items-center gap-2">
                                        <div className="flex-1">
                                            <div className="flex items-center justify-between mb-1">
                                                <span className="text-xs text-slate-400">{item.label}</span>
                                                <span className={`text-xs font-medium ${item.textColor}`}>{item.count}</span>
                                            </div>
                                            {/* Progress bar */}
                                            <div className="h-1 bg-[#334155] rounded-full overflow-hidden">
                                                <div
                                                    className={`h-full ${item.color} rounded-full transition-all duration-500`}
                                                    style={{ width: total > 0 ? `${(item.count / total) * 100}%` : '0%' }}
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

            </div>
        </div>
    )
}

export default Dashboard
