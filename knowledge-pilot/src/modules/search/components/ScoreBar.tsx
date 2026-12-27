// src/modules/search/components/ScoreBar.tsx
interface ScoreBarProps {
  score: number
}

export function ScoreBar({ score }: ScoreBarProps) {
  const pct = Math.round(score * 100)
  const color =
    pct >= 70 ? 'bg-success' :
    pct >= 50 ? 'bg-brand' :
    pct >= 30 ? 'bg-warning' :
                'bg-border-strong'

  return (
    <div className="flex items-center gap-2 shrink-0 w-24">
      <div className="flex-1 h-1 bg-surface-muted rounded-full overflow-hidden">
        <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
      </div>
      <span className="text-xs font-medium text-text-muted w-8 text-right tabular-nums">
        {pct}%
      </span>
    </div>
  )
}
