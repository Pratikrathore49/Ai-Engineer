import { ArrowUpRight, Calendar, Layers } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useDocumentPolling } from '../hooks/useDocumentPolling'
import type { Document } from '../types'
import { formatBytes } from '@shared/utils/format'
import { FileIcon } from './FileIcon'
import { StatusBadge } from './StatusBadge'

interface DocumentRowProps {
  doc: Document
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export function DocumentRow({ doc }: DocumentRowProps) {
  const navigate = useNavigate()
  useDocumentPolling(doc)

  return (
    <div
      onClick={() => doc.status === 'ready' && navigate(`/documents/${doc.document_id}`)}
      className={`group flex items-center gap-4 px-5 py-3.5 transition-colors ${doc.status === 'ready' ? 'hover:bg-surface-muted/70 cursor-pointer' : 'hover:bg-surface-muted/40'}`}
    >
      <FileIcon fileType={doc.file_type} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-sm font-medium text-text-primary truncate">{doc.filename}</p>
          <span className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 rounded-md border border-border bg-app-bg-muted text-text-muted uppercase tracking-wide">
            {doc.file_type}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-3 text-[11px] text-text-muted">
          <span>{formatBytes(doc.file_size_bytes)}</span>
          <span className="inline-flex items-center gap-1"><Calendar size={11} />{formatDate(doc.created_at)}</span>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-3">
        {doc.status === 'ready' && doc.chunk_count !== undefined && (
          <span className="inline-flex items-center gap-1.5 text-xs text-text-muted px-2 py-1 rounded-lg bg-app-bg-muted border border-border">
            <Layers size={12} className="text-brand" />
            {doc.chunk_count} chunks
          </span>
        )}
      </div>

      <StatusBadge status={doc.status} />

      <div className="w-8 flex justify-end">
        {doc.status === 'ready' ? (
          <ArrowUpRight size={16} className="text-text-muted group-hover:text-brand transition-colors" />
        ) : (
          <span className="w-4 h-4" />
        )}
      </div>
    </div>
  )
}
