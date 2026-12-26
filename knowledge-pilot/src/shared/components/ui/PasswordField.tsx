// src/shared/components/ui/PasswordField.tsx
import { Eye, EyeOff } from 'lucide-react'
import type { InputHTMLAttributes } from 'react'
import type { FieldError } from 'react-hook-form'
import { useToggle } from '@shared/hooks/useToggle'

interface PasswordFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  error?: FieldError
}

export function PasswordField({ label, error, id, ...inputProps }: PasswordFieldProps) {
  const [visible, toggleVisible] = useToggle(false)
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-')

  return (
    <div>
      <label htmlFor={fieldId} className="block text-sm mb-1 text-text-secondary">
        {label}
      </label>
      <div className="relative">
        <input
          id={fieldId}
          type={visible ? 'text' : 'password'}
          {...inputProps}
          className={`w-full px-3 py-2 pr-10 rounded-lg bg-app-bg-muted border outline-none transition-colors
            focus:border-brand/60
            ${error ? 'border-danger/60' : 'border-border'}`}
        />
        <button
          type="button"
          onClick={toggleVisible}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary transition-colors"
        >
          {visible ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      {error && (
        <p className="text-[11px] text-danger mt-1">{error.message}</p>
      )}
    </div>
  )
}
