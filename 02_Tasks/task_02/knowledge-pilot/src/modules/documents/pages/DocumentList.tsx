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
    // Uses semantic theme tokens (defined in styles/globals.css) instead of hardcoded colors.
    // This keeps light/dark themes consistent and makes future palette changes centralized.
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-surface-muted border border-border text-text-secondary text-[11px] mb-3">
            <FileText size={12} className="text-brand" />
            Knowledge sources
          </div>
          <h1 className="text-2xl font-semibold text-text-primary tracking-tight">My Documents</h1>
          <p className="text-text-muted text-sm mt-1.5">Upload and manage the files that power your AI answers.</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => refetch()}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-muted text-sm transition-colors"
            title="Refresh"
          >
            <RefreshCw size={14} className={isFetching ? 'animate-spin' : ''} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <UploadButton isPending={uploadMutation.isPending} onFileSelect={(file) => uploadMutation.mutate(file)} />
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface/80 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by filename..."
              className="w-full pl-9 pr-3 py-2.5 bg-app-bg-muted border border-border rounded-xl text-sm text-text-primary placeholder-text-muted outline-none focus:border-brand/60 transition-colors"
            />
          </div>
          <div className="inline-flex items-center gap-2 px-3 py-2.5 rounded-xl border border-border bg-app-bg-muted text-text-muted text-xs">
            <Filter size={14} />
            <span>{documents?.total ?? 0} total</span>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface/80 overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <p className="text-sm text-text-secondary">
            {isLoading ? 'Loading documents...' : (
              <>
                <span className="text-text-primary font-medium">{items.length}</span>
                {query ? ` matching "${search.trim()}" on this page` : ` document${items.length !== 1 ? 's' : ''} on this page`}
              </>
            )}
          </p>
          {isFetching && !isLoading && (
            <span className="text-[11px] text-text-muted inline-flex items-center gap-1.5"><Loader2 size={12} className="animate-spin" />Updating</span>
          )}
        </div>

        {isLoading && (
          <div className="p-4 space-y-2">
            {[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-14 rounded-xl bg-surface-muted animate-pulse" />)}
          </div>
        )}

        {!isLoading && items.length === 0 && <DocumentEmptyState />}

        {!isLoading && items.length > 0 && (
          <div className="divide-y divide-border">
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

      <p className="text-[11px] text-text-muted text-center">Supported formats: PDF, TXT, MD · Max size 10MB per file</p>
    </div>
  )
}

export default DocumentList
