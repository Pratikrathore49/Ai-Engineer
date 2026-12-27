// src/modules/search/components/DocumentFilter.tsx
import type { Document } from '@modules/documents/types'

interface DocumentFilterProps {
  value: string
  docs: Document[]
  topK: number
  onChange: (documentId: string) => void
  onTopKChange: (topK: number) => void
}

const TOP_K_OPTIONS = [3, 5, 10, 15]

export function DocumentFilter({ value, docs, topK, onChange, onTopKChange }: DocumentFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 p-4 bg-surface border border-border rounded-2xl">
      {/* Top K */}
      <div className="flex items-center gap-2">
        <label className="text-xs text-text-muted whitespace-nowrap">Results:</label>
        <select
          value={topK}
          onChange={e => onTopKChange(Number(e.target.value))}
          className="bg-surface-muted text-sm text-text-primary border border-border rounded-lg px-2.5 py-1.5 outline-none focus:border-brand/60 transition-colors"
        >
          {TOP_K_OPTIONS.map(n => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>

      {/* Document filter */}
      <div className="flex items-center gap-2 flex-1 min-w-[180px]">
        <label className="text-xs text-text-muted whitespace-nowrap">Document:</label>
        <select
          value={value}
          onChange={e => onChange(e.target.value)}
          className="flex-1 bg-surface-muted text-sm text-text-primary border border-border rounded-lg px-2.5 py-1.5 outline-none focus:border-brand/60 transition-colors"
        >
          <option value="">All documents</option>
          {docs.map(d => (
            <option key={d.document_id} value={d.document_id}>
              {d.filename}
            </option>
          ))}
        </select>
      </div>
    </div>
  )
}
