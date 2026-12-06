import { FileText } from 'lucide-react'

interface FileIconProps {
  fileType: string
}

const STYLES: Record<string, string> = {
  pdf: 'bg-danger-soft border-danger/20 text-danger',
  md: 'bg-info-soft border-info/20 text-info',
  txt: 'bg-brand-soft border-brand/20 text-brand',
}

export function FileIcon({ fileType }: FileIconProps) {
  // File type accents use semantic token families to stay readable in light/dark modes.
  const style = STYLES[fileType.toLowerCase()] ?? 'bg-brand-soft border-brand/20 text-brand'
  return (
    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${style}`}>
      <FileText size={17} />
    </div>
  )
}
