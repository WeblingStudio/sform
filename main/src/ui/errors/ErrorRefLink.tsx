import React from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { joinClasses } from '../../utils/class'

interface ErrorRefLinkProps {
  // id of the field this link targets. Used as the href anchor and to locate the
  // DOM element for scroll + focus. Must match the input component's `id` prop.
  fieldId: string
  // Human-readable error description shown as link text (from ValidationEntry.label).
  label: string
  className?: string
  // Called before scrolling — override for external routers (e.g. React Router).
  // When omitted, navigation is handled automatically via FormProgressContext
  // if the field was registered by usePageFieldRegistration.
  onNavigate?: () => void | Promise<void>
}

export function ErrorRefLink({ fieldId, label, className, onNavigate }: ErrorRefLinkProps) {
  const progressCtx = useFormProgressContext()

  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()

    if (onNavigate) {
      await onNavigate()
    } else {
      const pageIndex = progressCtx?.getPageIndexForField(fieldId)
      if (pageIndex !== undefined) {
        progressCtx!.goToPage(pageIndex)
      }
    }

    // Defer scroll + focus to allow any page navigation to complete and the target
    // field to be rendered before we attempt to locate it in the DOM.
    requestAnimationFrame(() => {
      const field = document.getElementById(fieldId)
      if (!field) return
      field.scrollIntoView({ behavior: 'smooth', block: 'center' })
      field.focus({ preventScroll: true })
      field.classList.add('sform-highlight-error')
      setTimeout(() => {
        field.classList.remove('sform-highlight-error')
      }, 3500)
    })
  }

  return (
    <a
      href={`#${fieldId}`}
      className={joinClasses('sform-error-link', className)}
      onClick={handleClick}
    >
      {label}
    </a>
  )
}
