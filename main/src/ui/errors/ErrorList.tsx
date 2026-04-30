import { useFormErrorsContext } from '../../context/FormErrorsContext'
import { ErrorRefLink } from './ErrorRefLink'
import { joinClasses } from '../../utils/class'

export interface FieldErrorEntry {
  fieldId: string
  // Human-readable error description (from ValidationEntry.label) shown as the link text.
  label: string
  // Called before scrolling — allows multi-page forms to navigate to the correct page.
  // FUTURE: populated automatically by FormErrorsContext using FormProgressContext.
  onNavigate?: () => void | Promise<void>
}

interface ErrorListProps {
  // Explicit error list — use when onNavigate callbacks are needed (e.g. multi-page forms).
  // When omitted, errors are read from FormErrorsContext after the first submit attempt.
  errors?: FieldErrorEntry[]
  className?: string
  heading?: string
}

// Shown on submit attempt only, not during active input. When placed inside a <Form>,
// errors self-populate from context after the first submit. The consumer can also pass
// errors explicitly to supply onNavigate callbacks for multi-page navigation.
// role="alert" announces the list immediately when it is inserted into the DOM,
// which is correct for a submit-attempt error summary.
export function ErrorList({
  errors,
  className,
  heading = 'Please correct the following errors:',
}: ErrorListProps) {
  const ctx = useFormErrorsContext()
  const resolvedErrors: FieldErrorEntry[] = errors ?? (ctx?.hasSubmitted ? ctx.getErrorEntries() : [])

  if (resolvedErrors.length === 0) return null

  return (
    <div
      role="alert"
      aria-atomic="true"
      className={joinClasses('sform-error-list', className)}
    >
      <p className="sform-error-list-heading">{heading}</p>
      <ul className="sform-error-list-items">
        {resolvedErrors.map(({ fieldId, label, onNavigate }) => (
          <li key={`${fieldId}:${label}`}>
            <ErrorRefLink fieldId={fieldId} label={label} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </div>
  )
}
