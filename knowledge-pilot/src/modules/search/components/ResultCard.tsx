// src/modules/search/components/ResultCard.tsx
import { useState } from 'react'
import { ChevronDown, ChevronUp, FileText } from 'lucide-react'
import { ScoreBar } from './ScoreBar'
import type { RetrievedChunk } from '../types'

interface ResultCardProps {
  result: RetrievedChunk
  rank: number
}

const PREVIEW_LENGTH = 280

export function ResultCard({ result, rank }: ResultCardProps) {
  const [expanded, setExpanded] = useState(false)
  const isLong = result.content.length > PREVIEW_LENGTH
  const displayText = expanded ? result.content : result.content.slice(0, PREVIEW_LENGTH)

  return (
    <div className="bg-surface border border-border rounded-2xl overflow-hidden hover:border-border-strong transition-colors">
      {/* Header */}
      <div className="flex items-center gap-3 px-4 py-3 border-b border-border/60">
        <div className="w-6 h-6 bg-brand-soft rounded-md flex items-center justify-center shrink-0">
          <span className="text-xs font-bold text-brand">#{rank}</span>
        </div>
        <div className="flex-1 min-w-0 flex items-center gap-1.5">
          <FileText size={12} className="text-text-muted shrink-0" />
          <span className="text-xs font-medium text-text-primary truncate">
            {result.filename}
          </span>
          <span className="text-xs text-text-muted shrink-0">
            · chunk {result.chunk_index}
          </span>
        </div>
        <ScoreBar score={result.similarity_score} />
      </div>

      {/* Content */}
      <div className="px-4 py-3">
        <p className="text-sm text-text-secondary leading-relaxed">
          {displayText}
          {!expanded && isLong && <span className="text-text-muted">…</span>}
        </p>
        {isLong && (
          <button
            onClick={() => setExpanded(v => !v)}
            className="flex items-center gap-1 mt-2 text-xs text-brand hover:text-brand-hover transition-colors"
          >
            {expanded
              ? <><ChevronUp size={11} />Show less</>
              : <><ChevronDown size={11} />Show more</>
            }
          </button>
        )}
      </div>
    </div>
  )
}
