import { useFormErrorsContext } from '../../context/FormErrorsContext'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { ErrorRefLink } from './ErrorRefLink'
import { joinClasses } from '../../utils/class'

export interface FieldErrorEntry {
  fieldId: string
  // Human-readable error description (from ValidationEntry.label) shown as the link text.
  label: string
  // Called before scrolling — override for external routers (e.g. React Router).
  // When omitted, navigation is handled automatically via FormProgressContext.
  onNavigate?: () => void | Promise<void>
}

interface ErrorListProps {
  // Explicit error list — use when onNavigate callbacks are needed (e.g. multi-page forms).
  // When omitted, errors self-populate from context:
  //   hasSubmitted → all errors; hasAttemptedPageNavigation → current page errors only.
  errors?: FieldErrorEntry[]
  className?: string
  heading?: string
}

// Self-populates from context in two modes:
//   - After a submit attempt (hasSubmitted): shows all errors across all pages.
//   - After a next-click attempt (hasAttemptedPageNavigation): shows only errors for
//     fields registered on the current page. Resets when the user navigates to a new page.
// Pass errors explicitly only when onNavigate callbacks are needed.
// role="alert" announces the list immediately when it is inserted into the DOM.
export function ErrorList({
  errors,
  className,
  heading = 'Please correct the following errors:',
}: ErrorListProps) {
  const ctx = useFormErrorsContext()
  const progressCtx = useFormProgressContext()

  let resolvedErrors: FieldErrorEntry[]
  if (errors !== undefined) {
    resolvedErrors = errors
  } else if (ctx?.hasSubmitted) {
    resolvedErrors = ctx.getErrorEntries()
  } else if (progressCtx?.hasAttemptedPageNavigation) {
    resolvedErrors = (ctx?.getErrorEntries() ?? []).filter(
      ({ fieldId }) => progressCtx.getPageIndexForField(fieldId) === progressCtx.currentPageIndex
    )
  } else {
    resolvedErrors = []
  }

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
