// src/components/documents/DocumentEmptyState.tsx
// Shown when the document list is empty.

import { FileText, SearchX } from 'lucide-react'

interface DocumentEmptyStateProps {
    filtered?: boolean
}

export function DocumentEmptyState({ filtered = false }: DocumentEmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-14 h-14 bg-[#1a2640] border border-[#2a3a5a] rounded-2xl flex items-center justify-center mb-4">
                {filtered ? <SearchX size={24} className="text-slate-500" /> : <FileText size={24} className="text-slate-500" />}
            </div>
            <p className="text-sm font-medium text-slate-100">{filtered ? 'No matching documents' : 'No documents yet'}</p>
            <p className="text-xs text-slate-500 mt-1.5 max-w-sm leading-relaxed">
                {filtered ? 'Try adjusting your search or filters to find what you need.' : 'Click Upload to add your first document and start asking questions.'}
            </p>
        </div>
    )
}
