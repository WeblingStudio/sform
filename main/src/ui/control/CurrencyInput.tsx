import React from 'react'

interface CurrencyInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  currencySymbol?: string
  currencyCode?: string
}

export function CurrencyInput({
  id,
  label,
  className,
  required,
  currencySymbol = '$',
  currencyCode,
  ...rest
}: CurrencyInputProps) {
  const errorId = `${id}-error`
  const ariaLabel = currencyCode ? `${label} (${currencyCode})` : label

  return (
    <div className={['sform-field sform-field--currency', className].filter(Boolean).join(' ')}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="sform-currency-wrapper">
        {/* Decorative symbol — context carried by aria-label on the input */}
        <span className="sform-currency-symbol" aria-hidden="true">
          {currencySymbol}
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="transaction-amount"
          required={required}
          aria-required={required}
          aria-label={ariaLabel}
          aria-describedby={errorId}
          // FUTURE: onBlur wired to useFormValidation for currency format check
          // FUTURE: onChange wired to useInteractionCheck + useEntryDuration
          {...rest}
        />
      </div>
      {/* FUTURE: <InlineError id={errorId} fieldId={id} /> */}
      <span id={errorId} className="sform-error-slot" aria-live="polite" />
    </div>
  )
}
