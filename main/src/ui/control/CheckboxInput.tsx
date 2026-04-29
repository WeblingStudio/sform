import React from 'react'
import { InlineError } from '../errors/InlineError'

interface CheckboxInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  // ReactNode supports inline links inside label text (e.g. terms of service)
  label: React.ReactNode
  className?: string
  error?: string | null
}

export function CheckboxInput({ id, label, className, required, error, ...rest }: CheckboxInputProps) {
  return (
    <div className={['sform-field sform-field--checkbox', className].filter(Boolean).join(' ')}>
      <input
        type="checkbox"
        id={id}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        // FUTURE: onChange wired to useInteractionCheck
        {...rest}
      />
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <InlineError fieldId={id} error={error} />
    </div>
  )
}
