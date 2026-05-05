import React, { useCallback, useEffect, useRef } from 'react'
import { usePreventSpamClicks } from '../../hooks/usePreventSpamClicks'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { joinClasses } from '../../utils/class'

/**
 * Submit / action button with two independent behaviours:
 *
 * Spam gate (`isLocked` from `usePreventSpamClicks`):
 *   - Disabled after the first click to prevent double-submission.
 *   - Extra clicks are counted and reported to `UserActionsContext` for telemetry.
 *   - Resets automatically when `isLoading` transitions from true → false, signalling
 *     that the async operation completed and the form is ready for another attempt.
 *   - If `isLoading` is never provided the gate stays closed for the component lifetime.
 *     In that case, use `type="button"` with manual state management, or supply `isLoading`.
 *
 * Loading state (`isLoading` prop — consumer-owned):
 *   - Renders a spinner and visually-hidden "Loading…" text; sets `aria-busy`.
 *   - Contributes to `disabled` independently of the spam gate.
 *   - The consumer is responsible for setting this based on their async lifecycle.
 */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  className?: string
  variant?: 'primary' | 'secondary' | 'ghost'
  isLoading?: boolean
}

export function Button({
  children,
  className,
  variant = 'primary',
  isLoading,
  type = 'button',
  disabled,
  ...rest
}: ButtonProps) {
  const { onClick: externalOnClick, ...buttonRest } = rest

  const { isLocked, clickCount, onClickWrapper, reset } = usePreventSpamClicks()
  const userActionsCtx = useUserActionsContext()
  const prevIsLoadingRef = useRef(isLoading)

  const handleButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (type === 'submit') {
        // e.preventDefault() + requestSubmit() is required because React 18 flushes
        // setIsLocked(true) synchronously inside onClickWrapper, disabling the button
        // before the browser fires the submit event. requestSubmit() fires the submit
        // event after the handler returns, bypassing that timing issue.
        e.preventDefault()
        const form = e.currentTarget.form
        onClickWrapper(externalOnClick)(e)
        form?.requestSubmit()
      } else {
        onClickWrapper(externalOnClick)(e)
      }
    },
    [externalOnClick, onClickWrapper, type]
  )

  useEffect(() => {
    if (clickCount > 0) userActionsCtx?.reportSpamClicks(clickCount)
  }, [clickCount, userActionsCtx])

  // Reset spam gate only when isLoading transitions true → false (async operation done).
  // Avoids unlocking on initial render or when isLoading is never provided.
  useEffect(() => {
    if (prevIsLoadingRef.current && !isLoading) reset()
    prevIsLoadingRef.current = isLoading
  }, [isLoading])

  return (
    <button
      type={type}
      disabled={disabled || isLoading || isLocked}
      aria-busy={isLoading ? 'true' : undefined}
      className={joinClasses('sform-btn', `sform-btn--${variant}`, className)}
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
