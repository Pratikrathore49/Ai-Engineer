import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { Document } from '../types'

interface StatusBadgeProps {
  status: Document['status']
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-full">
        <CheckCircle2 size={12} />
        Ready
      </span>
    )
  }
  if (status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-full">
        <Loader2 size={12} className="animate-spin" />
        Processing
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-rose-300 bg-rose-500/10 border border-rose-500/20 px-2.5 py-1 rounded-full">
      <AlertCircle size={12} />
      Failed
    </span>
  )
}
