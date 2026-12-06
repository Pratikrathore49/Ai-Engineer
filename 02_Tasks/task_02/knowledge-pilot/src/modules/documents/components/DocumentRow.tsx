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
      className={`group flex items-center gap-4 px-5 py-3.5 transition-colors ${doc.status === 'ready' ? 'hover:bg-[#17233a] cursor-pointer' : 'hover:bg-[#162136]'}`}
    >
      <FileIcon fileType={doc.file_type} />

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 min-w-0">
          <p className="text-sm font-medium text-slate-200 truncate group-hover:text-white transition-colors">{doc.filename}</p>
          <span className="hidden sm:inline-flex text-[10px] px-1.5 py-0.5 rounded-md border border-[#2f3f5f] bg-[#0f172a] text-slate-400 uppercase tracking-wide">
            {doc.file_type}
          </span>
        </div>
        <div className="mt-1 flex items-center gap-3 text-[11px] text-slate-500">
          <span>{formatBytes(doc.file_size_bytes)}</span>
          <span className="inline-flex items-center gap-1"><Calendar size={11} />{formatDate(doc.created_at)}</span>
        </div>
      </div>

      <div className="hidden md:flex items-center gap-3">
        {doc.status === 'ready' && doc.chunk_count !== undefined && (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-400 px-2 py-1 rounded-lg bg-[#0f172a] border border-[#2a3a5a]">
            <Layers size={12} className="text-blue-300" />
            {doc.chunk_count} chunks
          </span>
        )}
      </div>

      <StatusBadge status={doc.status} />

      <div className="w-8 flex justify-end">
        {doc.status === 'ready' ? (
          <ArrowUpRight size={16} className="text-slate-600 group-hover:text-blue-300 transition-colors" />
        ) : (
          <span className="w-4 h-4" />
        )}
      </div>
    </div>
  )
}
