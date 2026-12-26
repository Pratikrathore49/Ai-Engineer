// src/shared/components/ui/FormField.tsx
import type { InputHTMLAttributes } from 'react'
import type { FieldError } from 'react-hook-form'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: FieldError
}

export function FormField({ label, error, id, ...inputProps }: FormFieldProps) {
  const fieldId = id ?? label.toLowerCase().replace(/\s+/g, '-')

  return (
    <div>
      <label htmlFor={fieldId} className="block text-sm mb-1 text-text-secondary">
        {label}
      </label>
      <input
        id={fieldId}
        {...inputProps}
        className={`w-full px-3 py-2 rounded-lg bg-app-bg-muted border outline-none transition-colors
          focus:border-brand/60
          ${error ? 'border-danger/60' : 'border-border'}
          ${inputProps.className ?? ''}`}
      />
      {error && (
        <p className="text-[11px] text-danger mt-1">{error.message}</p>
      )}
    </div>
  )
}
