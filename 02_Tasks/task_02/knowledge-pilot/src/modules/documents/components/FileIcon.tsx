import { FileText } from 'lucide-react'

interface FileIconProps {
  fileType: string
}

const STYLES: Record<string, string> = {
  pdf: 'bg-rose-500/10 border-rose-500/20 text-rose-300',
  md: 'bg-violet-500/10 border-violet-500/20 text-violet-300',
  txt: 'bg-sky-500/10 border-sky-500/20 text-sky-300',
}

export function FileIcon({ fileType }: FileIconProps) {
  const style = STYLES[fileType.toLowerCase()] ?? 'bg-blue-500/10 border-blue-500/20 text-blue-300'
  return (
    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${style}`}>
      <FileText size={17} />
    </div>
  )
}
