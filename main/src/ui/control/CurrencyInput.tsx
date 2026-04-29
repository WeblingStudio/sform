import React from 'react'
import { InlineError } from '../errors/InlineError'

interface CurrencyInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  currencySymbol?: string
  currencyCode?: string
  error?: string | null
}

export function CurrencyInput({
  id,
  label,
  className,
  required,
  currencySymbol = '$',
  currencyCode,
  error,
  ...rest
}: CurrencyInputProps) {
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
          aria-describedby={`${id}-error`}
          // FUTURE: onBlur wired to useFormValidation for currency format check
          // FUTURE: onChange wired to useInteractionCheck + useEntryDuration
          {...rest}
        />
      </div>
      <InlineError fieldId={id} error={error} />
    </div>
  )
}
