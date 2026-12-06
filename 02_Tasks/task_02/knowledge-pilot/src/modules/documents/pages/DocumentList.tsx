import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { FileText, Filter, Loader2, RefreshCw, Search } from 'lucide-react'
import { DocumentEmptyState } from '../components/DocumentEmptyState'
import { DocumentRow } from '../components/DocumentRow'
import { Pagination } from '../components/Pagination'
import { UploadButton } from '../components/UploadButton'
import { useDocumentUpload } from '../hooks/useDocumentUpload'
import { listDocuments } from '../services/documentService'

const PAGE_SIZE = 10

function DocumentList() {
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data: documents, isLoading, isFetching, refetch } = useQuery({
    queryKey: ['documents', page],
    queryFn: () => listDocuments(page, PAGE_SIZE),
    refetchInterval: 5000,
    placeholderData: (prev) => prev,
  })

  const uploadMutation = useDocumentUpload()
  const allItems = documents?.items ?? []
  const query = search.trim().toLowerCase()
  const items = query ? allItems.filter((d) => d.filename.toLowerCase().includes(query)) : allItems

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
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-slate-300 hover:text-white hover:bg-[#18243d] text-sm transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <UploadButton isPending={uploadMutation.isPending} onFileSelect={(file) => uploadMutation.mutate(file)} />
        </div>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by filename..."
              className="w-full pl-9 pr-3 py-2.5 bg-[#0f172a] border border-[#2a3a5a] rounded-xl text-sm text-slate-200 placeholder-slate-500 outline-none focus:border-blue-500/60 transition-colors"
            />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-[#2a3a5a] bg-[#0f172a] text-slate-400 text-xs">
            <Filter size={14} />
            <span>{documents?.total ?? 0} total</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-[#26324a] bg-[#121c31]/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#26324a] flex items-center justify-between">
          <p className="text-sm text-slate-300">
            {isLoading ? 'Loading documents...' : (
              <>
                <span className="text-white font-medium">{items.length}</span>
                {query ? ` matching "${search.trim()}" on this page` : ` document${items.length !== 1 ? 's' : ''} on this page`}
              </>
            )}
          </p>
          {isFetching && !isLoading && (
            <span className="text-[11px] text-slate-500 inline-flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Updating</span>
          )}
        </div>

        {isLoading && (
          <div className="p-4 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl bg-[#18243d] animate-pulse" />)}
          </div>
        )}

        {!isLoading && items.length === 0 && <DocumentEmptyState />}

        {!isLoading && items.length > 0 && (
          <div className="divide-y divide-[#22304a]">
            {items.map((doc) => (
              <DocumentRow key={doc.document_id} doc={doc} />
            ))}
          </div>
        )}
      </div>

      {documents && (
        <Pagination
          page={documents.page}
          totalPages={documents.total_pages}
          total={documents.total}
          limit={PAGE_SIZE}
          onPageChange={setPage}
        />
      )}

      <p className="text-[11px] text-slate-600 text-center">Supported formats: PDF, TXT, MD · Max size 10MB per file</p>
    </div>
  )
}

export default DocumentList
