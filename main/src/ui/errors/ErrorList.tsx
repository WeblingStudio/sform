import React from 'react'
import { ErrorRefLink } from './ErrorRefLink'

export interface FieldErrorEntry {
  fieldId: string
  // Human-readable error description (from ValidationEntry.label) shown as the link text.
  label: string
  // Called before scrolling — allows multi-page forms to navigate to the correct page.
  // FUTURE: populated automatically by FormErrorsContext using FormProgressContext.
  onNavigate?: () => void | Promise<void>
}

interface ErrorListProps {
  // All active field errors across the form. Provided by FormErrorsContext on submit attempt.
  // Order determines display order — pass fields in their visual top-to-bottom order.
  errors?: FieldErrorEntry[]
  className?: string
  heading?: string
}

// Shown on submit attempt only, not during active input. The parent (Form or consumer)
// controls when this is rendered — typically gated on a `hasSubmitted` flag.
// role="alert" announces the list immediately when it is inserted into the DOM,
// which is correct for a submit-attempt error summary.
export function ErrorList({
  errors = [],
  className,
  heading = 'Please correct the following errors:',
}: ErrorListProps) {
  if (errors.length === 0) return null

  return (
    <div
      role="alert"
      aria-atomic="true"
      className={['sform-error-list', className].filter(Boolean).join(' ')}
    >
      <p className="sform-error-list-heading">{heading}</p>
      <ul className="sform-error-list-items">
        {errors.map(({ fieldId, label, onNavigate }) => (
          <li key={`${fieldId}:${label}`}>
            <ErrorRefLink fieldId={fieldId} label={label} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  )
}
