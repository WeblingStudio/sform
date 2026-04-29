import React from 'react'

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  // type defaults to 'text'; pass 'email', 'tel', 'url', 'search', 'password' as needed
}

export function TextInput({ id, label, className, required, type = 'text', ...rest }: TextInputProps) {
  const errorId = `${id}-error`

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
        aria-describedby={errorId}
        // FUTURE: onFocus, onBlur, onChange wired to useInteractionCheck + useEntryDuration
        {...rest}
      />
      {/* FUTURE: <InlineError id={errorId} fieldId={id} /> */}
      <span id={errorId} className="sform-error-slot" aria-live="polite" />
    </div>
  )
}
