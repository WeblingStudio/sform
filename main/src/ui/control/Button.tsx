import React, { useCallback, useEffect, useRef } from 'react'
import { usePreventSpamClicks } from '../../hooks/usePreventSpamClicks'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { useFormErrorsContext } from '../../context/FormErrorsContext'
import { joinClasses } from '../../utils/class'

/**
 * Submit / action button with two independent behaviours:
 *
 * Spam gate (`isLocked` from `usePreventSpamClicks`):
 *   - Locks after the first click that triggers a real submission (no validation errors).
 *   - When locked, the button uses `aria-disabled` rather than `disabled` so the browser
 *     still fires click events — this is what allows repeat clicks to be counted for
 *     telemetry. The handler itself suppresses the second submission.
 *   - Clicks while validation errors are visible are counted but do not lock — the user
 *     must be able to fix errors and resubmit. The gate resets automatically when errors
 *     appear (so the next valid submit is treated as a fresh attempt).
 *   - Resets when `isLoading` transitions true → false (async operation completed).
 *   - Falls back to a 500 ms auto-reset when `isLoading` is not provided.
 *
 * Loading state (`isLoading` prop — consumer-owned):
 *   - Renders a spinner and visually-hidden "Loading…" text; sets `aria-busy`.
 *   - Uses the native `disabled` attribute — loading is not a transient UI lock, it is
 *     a genuine inability to interact, so keyboard and pointer events should be blocked.
 */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  className?: string
  variant?: 'primary' | 'secondary' | 'ghost'
  isLoading?: boolean
  // Called on every click after the first within a single submission attempt.
  // Receives the total click count (always ≥ 2). Useful for UX telemetry — indicates
  // user frustration or perceived unresponsiveness. Not a security signal.
  onSpamClick?: (clickCount: number) => void
}

const FALLBACK_RESET_MS = 500

export function Button({
  children,
  className,
  variant = 'primary',
  isLoading,
  onSpamClick,
  type = 'button',
  disabled,
  ...rest
}: ButtonProps) {
  const { onClick: externalOnClick, ...buttonRest } = rest

  const { isLocked, clickCount, onClickWrapper, reset } = usePreventSpamClicks()
  const userActionsCtx = useUserActionsContext()
  const errorsCtx = useFormErrorsContext()

  const prevIsLoadingRef = useRef(isLoading)
  const prevHasErrorsRef = useRef(errorsCtx?.hasErrors ?? false)

  const handleButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (type === 'submit') {
        // e.preventDefault() + requestSubmit() is required because React 18 flushes
        // setIsLocked(true) synchronously inside onClickWrapper, disabling the button
        // before the browser fires the submit event. requestSubmit() fires the submit
        // event after the handler returns, bypassing that timing issue.
        e.preventDefault()
        const hasErrors = errorsCtx?.hasErrors ?? false
        // Always count the click. When errors are present, pass no handler and don't
        // lock — the user needs to fix errors and resubmit. The gate will reset via
        // the prevHasErrors effect when errors clear.
        onClickWrapper(hasErrors ? undefined : externalOnClick, !hasErrors)(e)
        if (!hasErrors && !isLocked) {
          e.currentTarget.form?.requestSubmit()
          if (isLoading === undefined) setTimeout(reset, FALLBACK_RESET_MS)
        }
      } else {
        onClickWrapper(externalOnClick)(e)
      }
    },
    [errorsCtx?.hasErrors, externalOnClick, isLocked, isLoading, onClickWrapper, reset, type]
  )

  useEffect(() => {
    if (clickCount < 1) return
    userActionsCtx?.reportSpamClicks(clickCount)
    if (clickCount > 1) onSpamClick?.(clickCount)
  }, [clickCount, onSpamClick, userActionsCtx])

  // Reset gate when validation errors appear after a submit — user must fix them and resubmit.
  useEffect(() => {
    const hasErrors = errorsCtx?.hasErrors ?? false
    if (!prevHasErrorsRef.current && hasErrors) reset()
    prevHasErrorsRef.current = hasErrors
  }, [errorsCtx?.hasErrors, reset])

  // Reset gate when async operation completes (isLoading: true → false).
  useEffect(() => {
    if (prevIsLoadingRef.current && !isLoading) reset()
    prevIsLoadingRef.current = isLoading
  }, [isLoading, reset])

  const isNativelyDisabled = disabled
  const isAriaDisabled = isNativelyDisabled || isLocked || isLoading

  return (
    <button
      type={type}
      disabled={isNativelyDisabled}
      aria-disabled={isAriaDisabled || undefined}
      aria-busy={isLoading ? 'true' : undefined}
      className={joinClasses('sform-btn', `sform-btn--${variant}`, isLocked && 'sform-btn--locked', className)}
      onClick={handleButtonClick}
      {...buttonRest}
    >
      {isLoading ? (
        <>
          <span className="sform-btn-spinner" aria-hidden="true" />
          <span className="sform-visually-hidden">Loading...</span>
        </>
      ) : (
        children
      )}
    </button>
  )
}
