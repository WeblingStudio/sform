import React from 'react'
import { joinClasses } from '../../utils/class'

interface ErrorRefLinkProps {
  // id of the field this link targets. Used as the href anchor and to locate the
  // DOM element for scroll + focus. Must match the input component's `id` prop.
  fieldId: string
  // Human-readable error description shown as link text (from ValidationEntry.label).
  label: string
  className?: string
  // Called before scrolling — gives the parent a chance to navigate to the correct
  // page in a multi-page form before the target field comes into the DOM.
  // FUTURE: wired to FormProgressContext to trigger page change automatically.
  onNavigate?: () => void | Promise<void>
}

export function ErrorRefLink({ fieldId, label, className, onNavigate }: ErrorRefLinkProps) {
  const handleClick = async (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault()

    if (onNavigate) {
      await onNavigate()
    }

    // Defer scroll + focus to allow any page navigation to complete and the target
    // field to be rendered before we attempt to locate it in the DOM.
    requestAnimationFrame(() => {
      const field = document.getElementById(fieldId)
      if (!field) return
      field.scrollIntoView({ behavior: 'smooth', block: 'center' })
      field.focus({ preventScroll: true })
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
