import { type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { usePageValidation } from '../../hooks/usePageValidation'
import { type FieldErrorEntry } from '../errors/ErrorList'
import { joinClasses } from '../../utils/class'

type NavDirection = 'next' | 'previous'

interface PageNavButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'type'> {
  direction: NavDirection
  variant?: 'primary' | 'secondary' | 'ghost'
  allowNavigationWithErrors?: boolean
  onValidate?: (pageErrors: FieldErrorEntry[]) => void
  children?: ReactNode
}

const DIRECTION_DEFAULTS: Record<NavDirection, { label: string; variant: 'primary' | 'secondary' | 'ghost' }> = {
  next:     { label: 'Next',     variant: 'primary'   },
  previous: { label: 'Previous', variant: 'secondary' },
} as const

export function PageNavButton({
  direction,
  variant,
  allowNavigationWithErrors = false,
  onValidate,
  children,
  className,
  disabled,
  onClick: externalOnClick,
  ...rest
}: PageNavButtonProps) {
  const ctx = useFormProgressContext()
  const { validateCurrentPage } = usePageValidation()

  if (!ctx || ctx.totalPageCount <= 1) return null

  const defaults = DIRECTION_DEFAULTS[direction]
  const isNext = direction === 'next'
  const isAtBoundary = isNext ? ctx.isLastPage : ctx.isFirstPage

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    externalOnClick?.(e)
    if (e.defaultPrevented) return
    if (isNext) {
      ctx.recordPageNavAttempt()
      const { isClean, pageErrors } = validateCurrentPage()
      onValidate?.(pageErrors)
      if (!isClean && !allowNavigationWithErrors) return
      ctx.nextPage()
    } else {
      ctx.prevPage()
    }
  }

  return (
    <button
      type="button"
      disabled={disabled || isAtBoundary}
      className={joinClasses('sform-btn', `sform-btn--${variant ?? defaults.variant}`, className)}
      onClick={handleClick}
      {...rest}
    >
      {children ?? defaults.label}
    </button>
  )
}
