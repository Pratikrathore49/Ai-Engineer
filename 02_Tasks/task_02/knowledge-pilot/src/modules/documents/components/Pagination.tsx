import { ChevronLeft, ChevronRight } from 'lucide-react'

interface PaginationProps {
  page: number
  totalPages: number
  total: number
  limit: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, totalPages, total, limit, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  const from = (page - 1) * limit + 1
  const to = Math.min(page * limit, total)

  return (
    <div className="flex items-center justify-between mt-4 px-1 gap-4">
      <p className="text-xs text-slate-500">
        Showing <span className="text-slate-300">{from}–{to}</span> of <span className="text-slate-300">{total}</span>
      </p>

      <div className="flex items-center gap-2">
        <button
          onClick={() => onPageChange(page - 1)}
          disabled={page === 1}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-sm text-slate-300 hover:bg-[#18243d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Previous page"
        >
          <ChevronLeft size={15} />
          Prev
        </button>

        <span className="px-3 py-2 text-xs text-slate-300 bg-[#0f172a] border border-[#2a3a5a] rounded-lg min-w-[76px] text-center">
          {page} / {totalPages}
        </span>

        <button
          onClick={() => onPageChange(page + 1)}
          disabled={page === totalPages}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#2a3a5a] bg-[#121c31] text-sm text-slate-300 hover:bg-[#18243d] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          aria-label="Next page"
        >
          Next
          <ChevronRight size={15} />
        </button>
      </div>
    </div>
  )
}
