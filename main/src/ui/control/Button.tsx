import React from 'react'

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode
  className?: string
  variant?: 'primary' | 'secondary' | 'ghost'
  isLoading?: boolean
}

export function Button({ children, className, variant = 'primary', isLoading, type = 'button', disabled, ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading ? 'true' : undefined}
      className={['sform-btn', `sform-btn--${variant}`, className].filter(Boolean).join(' ')}
      // FUTURE: onClick will be wrapped by usePreventSpamClicks to disable after first
      // click and detect spam attempts before the handler fires
      {...rest}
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
