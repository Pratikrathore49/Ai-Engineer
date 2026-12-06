import { Loader2, Upload } from 'lucide-react'
import { useRef } from 'react'

interface UploadButtonProps {
  isPending: boolean
  onFileSelect: (file: File) => void
}

export function UploadButton({ isPending, onFileSelect }: UploadButtonProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    onFileSelect(file)
    e.target.value = ''
  }

  return (
    <>
      <button
        onClick={() => fileInputRef.current?.click()}
        disabled={isPending}
        className="inline-flex items-center gap-2 px-4 py-2.5 bg-brand hover:bg-brand-hover disabled:opacity-60 disabled:cursor-not-allowed text-brand-contrast text-sm font-medium rounded-xl transition-colors shadow-lg shadow-brand/20"
      >
        {isPending ? <Loader2 size={16} className="animate-spin" /> : <Upload size={16} />}
        {isPending ? 'Uploading...' : 'Upload document'}
      </button>

      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.txt,.md"
        className="hidden"
        onChange={handleChange}
      />
    </>
  )
}
