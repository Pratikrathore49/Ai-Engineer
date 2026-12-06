import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/app/providers/ThemeProvider'

interface ThemeToggleProps {
  className?: string
}

export function ThemeToggle({ className = '' }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme()
  const isDark = theme === 'dark'

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center gap-2 rounded-xl border border-border bg-surface-muted/80 px-3 py-2 text-sm text-text-secondary hover:text-text-primary hover:bg-surface-elevated transition-colors ${className}`}
    >
      <span className="relative inline-flex h-5 w-5 items-center justify-center">
        <Sun size={15} className={`absolute transition-all ${isDark ? 'opacity-0 scale-75' : 'opacity-100 scale-100 text-warning'}`} />
        <Moon size={15} className={`absolute transition-all ${isDark ? 'opacity-100 scale-100 text-info' : 'opacity-0 scale-75'}`} />
      </span>
      <span className="hidden sm:inline font-medium">{isDark ? 'Dark' : 'Light'}</span>
    </button>
  )
}
