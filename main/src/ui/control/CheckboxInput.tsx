import React from 'react'

interface CheckboxInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  // ReactNode supports inline links inside label text (e.g. terms of service)
  label: React.ReactNode
  className?: string
}

export function CheckboxInput({ id, label, className, required, ...rest }: CheckboxInputProps) {
  const errorId = `${id}-error`

  return (
    <div className={['sform-field sform-field--checkbox', className].filter(Boolean).join(' ')}>
      <input
        type="checkbox"
        id={id}
        required={required}
        aria-required={required}
        aria-describedby={errorId}
        // FUTURE: onChange wired to useInteractionCheck
        {...rest}
      />
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {/* FUTURE: <InlineError id={errorId} fieldId={id} /> */}
      <span id={errorId} className="sform-error-slot" aria-live="polite" />
    </div>
  )
}
