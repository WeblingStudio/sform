import React from 'react'
import { InlineError } from '../errors/InlineError'

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  error?: string | null
  // type defaults to 'text'; pass 'email', 'tel', 'url', 'search', 'password' as needed
}

export function TextInput({ id, label, className, required, error, type = 'text', ...rest }: TextInputProps) {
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
        // FUTURE: onFocus, onBlur, onChange wired to useInteractionCheck + useEntryDuration
        {...rest}
      />
      <InlineError fieldId={id} error={error} />
    </div>
  )
}
