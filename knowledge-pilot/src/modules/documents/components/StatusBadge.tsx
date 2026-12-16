import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import type { Document } from '../types'

interface StatusBadgeProps {
  status: Document['status']
}

export function StatusBadge({ status }: StatusBadgeProps) {
  // Status colors come from semantic tokens so meaning stays consistent across themes.
  if (status === 'ready') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-success bg-success-soft border border-success/20 px-2.5 py-1 rounded-full">
        <CheckCircle2 size={12} />
        Ready
      </span>
    )
  }
  if (status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-warning bg-warning-soft border border-warning/20 px-2.5 py-1 rounded-full">
        <Loader2 size={12} className="animate-spin" />
        Processing
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-danger bg-danger-soft border border-danger/20 px-2.5 py-1 rounded-full">
      <AlertCircle size={12} />
      Failed
    </span>
  )
}
