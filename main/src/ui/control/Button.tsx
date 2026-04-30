import React, { useEffect } from 'react'
import { usePreventSpamClicks } from '../../hooks/usePreventSpamClicks'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { joinClasses } from '../../utils/class'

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

  useEffect(() => {
    if (clickCount > 0) userActionsCtx?.reportSpamClicks(clickCount)
  }, [clickCount, userActionsCtx])

  useEffect(() => {
    if (isLocked && !isLoading) {
      // Re-enable button when loading state is removed. This covers the common case where
      // the parent component manages loading state and allows retry after an async action.
      // FUTURE: more robust reset via FormErrorsContext when validation errors are present on submit.
      reset() // Call reset to re-enable the button and clear click count.
    }
  }, [isLocked, isLoading])

  return (
    <button
      type={type}
      disabled={disabled || isLoading || isLocked}
      aria-busy={isLoading ? 'true' : undefined}
      className={joinClasses('sform-btn', `sform-btn--${variant}`, className)}
      onClick={onClickWrapper(externalOnClick)}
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
