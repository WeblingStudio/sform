import React from 'react'

interface InlineErrorProps {
  // Must match the `id` of the associated input. Renders as id="${fieldId}-error",
  // which all input components already point to via aria-describedby.
  fieldId: string
  // Active error message for this field, provided by useFormValidation / FormErrorsContext.
  // Null or undefined = no error displayed.
  error?: string | null
  className?: string
}

// Replaces the <span id="${id}-error" className="sform-error-slot" ... /> stub
// rendered by input components. Must always be present in the DOM — aria-live
// only announces changes to existing regions, not newly mounted ones.
export function InlineError({ fieldId, error, className }: InlineErrorProps) {
  const errorId = `${fieldId}-error`

  return (
    <span
      id={errorId}
      className={['sform-error-slot', error ? 'sform-error-slot--active' : '', className].filter(Boolean).join(' ')}
      aria-live="polite"
      aria-atomic="true"
    >
      {error ?? ''}
    </span>
  )
}
