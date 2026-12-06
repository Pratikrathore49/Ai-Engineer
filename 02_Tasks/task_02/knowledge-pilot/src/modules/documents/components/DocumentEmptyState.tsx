import { FileText, UploadCloud } from 'lucide-react'

export function DocumentEmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
      <div className="relative mb-5">
        <div className="w-16 h-16 rounded-2xl bg-[#18243d] border border-[#2a3a5a] flex items-center justify-center">
          <FileText size={26} className="text-slate-400" />
        </div>
        <div className="absolute -right-2 -bottom-2 w-8 h-8 rounded-xl bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
          <UploadCloud size={14} className="text-blue-300" />
        </div>
      </div>
      <p className="text-base font-medium text-slate-100">No documents yet</p>
      <p className="text-sm text-slate-500 mt-1.5 max-w-sm leading-relaxed">
        Upload a PDF, TXT, or MD file to build your knowledge base and start asking questions.
      </p>
    </div>
  )
}
