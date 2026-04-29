import React from 'react'
import { InlineError } from '../errors/InlineError'

interface DateInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  error?: string | null
  // type defaults to 'date'; pass 'datetime-local', 'time', 'month', 'week' as needed
}

export function DateInput({ id, label, className, required, error, type = 'date', ...rest }: DateInputProps) {
  return (
    <div className={['sform-field', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        // FUTURE: onFocus, onBlur wired to useInteractionCheck + useEntryDuration
        {...rest}
      />
      <InlineError fieldId={id} error={error} />
    </div>
  )
}
