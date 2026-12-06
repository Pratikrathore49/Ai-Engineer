import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, Filter, Loader2, RefreshCw, Search } from 'lucide-react'
import { listDocuments } from '../lib/documents'
import type { DocumentListParams } from '../types'
import { DocumentRow } from '../components/documents/DocumentRow'
import { DocumentEmptyState } from '../components/documents/DocumentEmptyState'
import { UploadButton } from '../components/documents/UploadButton'
import { useDocumentUpload } from '../hooks/useDocumentUpload'

const LIMIT = 10

function DocumentList() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<DocumentListParams['status'] | ''>('')
  const [fileType, setFileType] = useState<DocumentListParams['file_type'] | ''>('')

  const params: DocumentListParams = {
    page,
    limit: LIMIT,
    ...(search.trim() && { search: search.trim() }),
    ...(status && { status }),
    ...(fileType && { file_type: fileType }),
  }

  const { data, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['documents', params],
    queryFn: () => listDocuments(params),
    refetchInterval: 5000,
    placeholderData: (prev) => prev,
  })

  const uploadMutation = useDocumentUpload()
  const docs = data?.items ?? []
  const totalPages = data?.total_pages ?? 1
  const total = data?.total ?? 0

  function handleSearch(v: string) { setSearch(v); setPage(1) }
  function handleStatus(v: string) { setStatus(v as typeof status); setPage(1) }
  function handleFileType(v: string) { setFileType(v as typeof fileType); setPage(1) }
  const hasFilters = !!(search || status || fileType)

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#16233b] border border-[#2a3a5a] text-slate-300 text-[11px] mb-3">
            <FileText size={12} className="text-blue-300" />
            Knowledge sources
          </div>
          <h1 className="text-2xl font-semibold text-white tracking-tight">My Documents</h1>
          <p className="text-slate-400 text-sm mt-1.5">Upload and manage the files that power your AI answers.</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={() => refetch()} className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-slate-300 hover:text-white hover:bg-[#18243d] text-sm transition-colors" title="Refresh">
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <UploadButton isPending={uploadMutation.isPending} onFileSelect={(file: File) => uploadMutation.mutate(file)} />
        </div>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              placeholder="Search by filename..."
              className="w-full pl-9 pr-3 py-2.5 bg-[#0f172a] border border-[#2a3a5a] rounded-xl text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-blue-500/60 transition-colors"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[#2a3a5a] bg-[#0f172a] text-slate-400">
              <Filter size={14} />
              <span className="text-xs">Filters</span>
            </div>
            <select value={status} onChange={(e) => handleStatus(e.target.value)} className="px-3 py-2.5 bg-[#0f172a] border border-[#2a3a5a] rounded-xl text-sm text-slate-300 outline-none focus:border-blue-500/60">
              <option value="">All statuses</option>
              <option value="ready">Ready</option>
              <option value="processing">Processing</option>
              <option value="failed">Failed</option>
            </select>
            <select value={fileType} onChange={(e) => handleFileType(e.target.value)} className="px-3 py-2.5 bg-[#0f172a] border border-[#2a3a5a] rounded-xl text-sm text-slate-300 outline-none focus:border-blue-500/60">
              <option value="">All types</option>
              <option value="pdf">PDF</option>
              <option value="txt">TXT</option>
              <option value="md">MD</option>
            </select>
            {hasFilters && (
              <button onClick={() => { setSearch(''); setStatus(''); setFileType(''); setPage(1) }} className="px-3 py-2.5 text-sm text-slate-400 hover:text-white transition-colors">
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26324a] flex items-center justify-between">
          <p className="text-sm text-slate-300">
            {isLoading ? 'Loading documents...' : <><span className="text-white font-medium">{total}</span> document{total !== 1 ? 's' : ''}{hasFilters ? ' matching filters' : ''}</>}
          </p>
          {isFetching && !isLoading && <span className="text-[11px] text-slate-500 inline-flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Updating</span>}
        </div>

        {isLoading ? (
          <div className="p-4 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl bg-[#18243d] animate-pulse" />)}
          </div>
        ) : docs.length === 0 ? (
          <DocumentEmptyState filtered={hasFilters} />
        ) : (
          <div className="divide-y divide-[#22304a]">
            {docs.map((doc) => <DocumentRow key={doc.document_id} doc={doc} />)}
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-4 px-1">
          <p className="text-xs text-slate-500">Page <span className="text-slate-300">{page}</span> of <span className="text-slate-300">{totalPages}</span></p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-sm text-slate-300 hover:bg-[#18243d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Previous</button>
            <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-sm text-slate-300 hover:bg-[#18243d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors">Next</button>
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-600 text-center">Supported formats: PDF, TXT, MD · Max size 10MB per file</p>
    </div>
  )
}

export default DocumentList
