import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEntryDuration } from '../../hooks/useEntryDuration'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'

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
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

  const interaction = useInteractionCheck()
  const duration = useEntryDuration()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  const ariaLabel = currencyCode ? `${label} (${currencyCode})` : label

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    duration.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    duration.handlers.onChange(e)
    setFormValue(e.currentTarget.value)
    externalOnChange?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    duration.handlers.onBlur(e)
    triggerValidation(e.currentTarget.value)
    userActionsCtx?.reportFieldActivity(
      id,
      { hasCompletedInteraction: interaction.hasCompletedInteraction, allTrusted: interaction.allTrusted },
      { isSuspicious: duration.isSuspicious, changeCount: duration.changeCount, minKeystrokeInterval: duration.minKeystrokeInterval }
    )
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field sform-field--currency', className)}>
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
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          {...inputRest}
        />
      </div>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
