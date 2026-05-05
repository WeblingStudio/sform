import React, { useCallback, useEffect } from 'react'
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

  const handleButtonClick = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>) => {
      if (type === 'submit') {
        // e.preventDefault() + requestSubmit() is required because React 18 flushes
        // setIsLocked(true) synchronously inside onClickWrapper, disabling the button
        // before the browser fires the submit event. requestSubmit() fires the submit
        // event after the handler returns, bypassing that timing issue.
        e.preventDefault()
        const form = e.currentTarget.form
        console.log('Submit button clicked - triggering form submit')
        onClickWrapper(externalOnClick)(e)
        form?.requestSubmit()
      } else {
        console.log('Button clicked - executing wrapped onClick handler')
        onClickWrapper(externalOnClick)(e)
      }
    },
    [externalOnClick, onClickWrapper, type]
  )

  useEffect(() => {
    if (clickCount > 0) userActionsCtx?.reportSpamClicks(clickCount)
  }, [clickCount, userActionsCtx])

  useEffect(() => {
    if (isLocked && !isLoading) {
      reset()
      console.log('Button unlocked - ready for new clicks')
    }
  }, [isLocked, isLoading])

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
