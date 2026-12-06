import { FileText, UploadCloud } from 'lucide-react'

export function DocumentEmptyState() {
  return (
    // Reusable empty state styled with semantic tokens for theme consistency.
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="relative mb-5">
        <div className="w-16 h-16 rounded-2xl bg-surface-muted border border-border flex items-center justify-center">
          <FileText size={26} className="text-text-muted" />
        </div>
        <div className="absolute -right-2 -bottom-2 w-8 h-8 rounded-xl bg-brand-soft border border-brand/20 flex items-center justify-center">
          <UploadCloud size={14} className="text-brand" />
        </div>
      </div>
      <p className="text-base font-medium text-text-primary">No documents yet</p>
      <p className="text-sm text-text-muted mt-1.5 max-w-sm leading-relaxed">
        Upload a PDF, TXT, or MD file to build your knowledge base and start asking questions.
      </p>
    </div>
  )
}
