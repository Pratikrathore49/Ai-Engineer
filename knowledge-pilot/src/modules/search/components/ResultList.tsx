// src/modules/search/components/ResultList.tsx
import { ResultCard } from './ResultCard'
import type { RetrievedChunk } from '../types'

interface ResultListProps {
  results: RetrievedChunk[]
}

export function ResultList({ results }: ResultListProps) {
  return (
    <div className="space-y-3">
      {results.map((result, i) => (
        <ResultCard key={result.chunk_id} result={result} rank={i + 1} />
      ))}
    </div>
  )
}
