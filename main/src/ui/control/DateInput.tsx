import React from 'react'

interface DateInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  // type defaults to 'date'; pass 'datetime-local', 'time', 'month', 'week' as needed
}

export function DateInput({ id, label, className, required, type = 'date', ...rest }: DateInputProps) {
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
        // FUTURE: onFocus, onBlur wired to useInteractionCheck + useEntryDuration
        {...rest}
      />
      {/* FUTURE: <InlineError id={errorId} fieldId={id} /> */}
      <span id={errorId} className="sform-error-slot" aria-live="polite" />
    </div>
  )
}
