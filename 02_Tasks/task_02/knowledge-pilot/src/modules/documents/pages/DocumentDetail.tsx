import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Calendar, FileText, HardDrive, Hash, Layers } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { getDocument } from '../services/documentService'
import { formatBytes } from '@shared/utils/format'
import { StatusBadge } from '../components/StatusBadge'

function formatDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })
}

function DocumentDetail() {
  const { id } = useParams<{ id: string }>()
  const { data: doc, isLoading, isError } = useQuery({
    queryKey: ['document', id],
    queryFn: () => getDocument(id!),
    enabled: !!id,
  })

  return (
    // Theme note: semantic tokens keep this screen consistent in both dark and light mode.
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link to="/documents" className="inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-border bg-surface text-text-secondary hover:text-text-primary hover:bg-surface-muted text-sm transition-colors">
          <ArrowLeft size={15} />
          Back
        </Link>
        <div className="h-5 w-px bg-border" />
        <p className="text-sm text-text-muted">Document details</p>
      </div>

      {isLoading && (
        <div className="rounded-2xl border border-border bg-surface/80 p-6 space-y-4">
          <div className="h-7 w-64 rounded bg-surface-muted animate-pulse" />
          <div className="h-4 w-96 rounded bg-surface-muted animate-pulse" />
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-2">
            {[0, 1, 2, 3].map(i => <div key={i} className="h-20 rounded-xl bg-surface-muted animate-pulse" />)}
          </div>
        </div>
      )}

      {isError && (
        <div className="rounded-2xl border border-danger/20 bg-danger-soft p-6 text-sm text-danger">
          Could not load this document. It may have been deleted or the API is unavailable.
        </div>
      )}

      {doc && (
        <>
          <div className="rounded-2xl border border-border bg-surface/80 p-6">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="flex items-start gap-4 min-w-0">
                <div className="w-12 h-12 rounded-xl bg-brand-soft border border-brand/20 flex items-center justify-center shrink-0">
                  <FileText size={22} className="text-brand" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl font-semibold text-text-primary truncate">{doc.filename}</h1>
                  <p className="text-xs text-text-muted mt-1 font-mono break-all">ID: {doc.document_id}</p>
                </div>
              </div>
              <StatusBadge status={doc.status} />
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
              <div className="rounded-xl border border-border bg-app-bg-muted/60 p-4">
                <p className="text-[11px] text-text-muted uppercase tracking-wider flex items-center gap-1.5"><HardDrive size={12} />Size</p>
                <p className="text-sm font-medium text-text-primary mt-2">{formatBytes(doc.file_size_bytes)}</p>
              </div>
              <div className="rounded-xl border border-border bg-app-bg-muted/60 p-4">
                <p className="text-[11px] text-text-muted uppercase tracking-wider flex items-center gap-1.5"><Hash size={12} />Type</p>
                <p className="text-sm font-medium text-text-primary mt-2 uppercase">{doc.file_type}</p>
              </div>
              <div className="rounded-xl border border-border bg-app-bg-muted/60 p-4">
                <p className="text-[11px] text-text-muted uppercase tracking-wider flex items-center gap-1.5"><Layers size={12} />Chunks</p>
                <p className="text-sm font-medium text-text-primary mt-2">{doc.chunk_count ?? '—'}</p>
              </div>
              <div className="rounded-xl border border-border bg-app-bg-muted/60 p-4">
                <p className="text-[11px] text-text-muted uppercase tracking-wider flex items-center gap-1.5"><Calendar size={12} />Created</p>
                <p className="text-sm font-medium text-text-primary mt-2">{formatDate(doc.created_at)}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface/80 p-6">
            <h2 className="text-sm font-semibold text-text-primary">What you can do next</h2>
            <p className="text-sm text-text-muted mt-2 leading-relaxed">
              This document is {doc.status === 'ready' ? 'indexed and ready. Use the Document Assistant on the right to ask questions about it, or go to Search to explore your knowledge base.' : doc.status === 'processing' ? 'still being processed. Chunking and embedding will finish shortly, then you can chat with it.' : 'in a failed state. Try re-uploading the file to index it again.'}
            </p>
            {doc.status === 'ready' && (
              <div className="mt-4 inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-success-soft border border-success/20 text-success text-xs">
                Ready for Q&A with citations
              </div>
            )}
          </div>
        </>
      )}
    </div>
  )
}

export default DocumentDetail
