// src/modules/search/components/SearchInput.tsx
import { Loader2, Search, X } from 'lucide-react'

interface SearchInputProps {
  value: string
  isSearching: boolean
  onChange: (value: string) => void
  onSubmit: () => void
}

export function SearchInput({ value, isSearching, onChange, onSubmit }: SearchInputProps) {
  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') onSubmit()
  }

  return (
    <div
      className={`flex items-center gap-3 bg-surface border rounded-2xl px-4 py-3.5 transition-colors ${
        value.length > 0 ? 'border-brand/50' : 'border-border'
      }`}
    >
      <Search size={16} className="text-text-muted shrink-0" />
      <input
        type="text"
        value={value}
        onChange={e => onChange(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Ask anything about your documents…"
        autoFocus
        className="flex-1 bg-transparent text-sm text-text-primary placeholder-text-muted outline-none"
      />
      {value && (
        <button
          type="button"
          onClick={() => onChange('')}
          className="text-text-muted hover:text-text-primary transition-colors"
        >
          <X size={14} />
        </button>
      )}
      <button
        type="button"
        onClick={onSubmit}
        disabled={!value.trim() || isSearching}
        className="flex items-center gap-2 px-4 py-1.5 bg-brand hover:bg-brand-hover disabled:opacity-40 disabled:cursor-not-allowed text-brand-contrast text-sm font-medium rounded-xl transition-colors shrink-0"
      >
        {isSearching
          ? <Loader2 size={14} className="animate-spin" />
          : <Search size={14} />
        }
        Search
      </button>
    </div>
  )
}
