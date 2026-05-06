import React, { useEffect, useRef, useState } from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEntryDuration } from '../../hooks/useEntryDuration'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'
import { AUTOFILL_ANIMATION_NAME } from '../../utils/autofill'
import {
  sanitizeCurrencyInput,
  parseCurrencyValue,
  formatCurrencyDisplay,
  stripCurrencyFormatting,
  computeCurrencyValues,
} from '../../utils/currency'
import type { CurrencyValues } from '../../utils/currency'

export type { CurrencyValues }

interface CurrencyInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  currencySymbol?: string
  currencyCode?: string
  error?: string | null
  allowNegative?: boolean
  wholeDollarsOnly?: boolean
  // Called on every sanitized change and after blur formatting. Return a string
  // to override what the input displays; return void to accept the default.
  onCurrencyChange?: (values: CurrencyValues) => string | void
}

export function CurrencyInput({
  id,
  label,
  className,
  required,
  currencySymbol = '$',
  currencyCode,
  error,
  allowNegative = false,
  wholeDollarsOnly = false,
  onCurrencyChange,
  ...rest
}: CurrencyInputProps) {
  const {
    onChange: externalOnChange,
    onFocus: externalOnFocus,
    onBlur: externalOnBlur,
    value: controlledValue,
    defaultValue,
    ...inputRest
  } = rest

  const formatOpts = { allowNegative, wholeDollarsOnly }

  const interaction = useInteractionCheck()
  const duration = useEntryDuration()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, { required, label })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  const isEditingRef = useRef(false)

  const [displayText, setDisplayText] = useState<string>(() => {
    const initial = controlledValue ?? defaultValue
    if (initial == null) return ''
    const num = parseFloat(String(Array.isArray(initial) ? initial[0] : initial))
    return isNaN(num) ? '' : formatCurrencyDisplay(num, formatOpts)
  })

  // Sync display when the controlled value changes from outside (e.g. form reset).
  // Skipped while the user is actively editing to avoid clobbering their input.
  useEffect(() => {
    if (isEditingRef.current || controlledValue == null) return
    const num = typeof controlledValue === 'number'
      ? controlledValue
      : parseFloat(String(controlledValue))
    setDisplayText(isNaN(num) ? '' : formatCurrencyDisplay(num, formatOpts))
    // formatOpts members are stable scalars; controlledValue drives the sync
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [controlledValue, allowNegative, wholeDollarsOnly])

  const ariaLabel = currencyCode ? `${label} (${currencyCode})` : label

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    isEditingRef.current = true
    interaction.handlers.onFocus(e)
    duration.handlers.onFocus(e)
    // Strip comma grouping so the user edits a plain number
    setDisplayText((prev) => stripCurrencyFormatting(prev))
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    duration.handlers.onChange(e)
    triggerValidation(e.currentTarget.value)

    const sanitized = sanitizeCurrencyInput(e.currentTarget.value, formatOpts)
    const values = computeCurrencyValues(sanitized, formatOpts)

    const overwrite = onCurrencyChange?.(values)
    const nextText = typeof overwrite === 'string' ? overwrite : sanitized

    setDisplayText(nextText)
    setFormValue(values.numericValue)
    externalOnChange?.(e)
  }

  const handleAnimationStart: React.AnimationEventHandler<HTMLInputElement> = (e) => {
    if (e.animationName === AUTOFILL_ANIMATION_NAME) {
      handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>)
      userActionsCtx?.reportFieldActivity(id, { hasCompletedInteraction: true, allTrusted: true })
    }
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    isEditingRef.current = false
    interaction.handlers.onBlur(e)
    duration.handlers.onBlur(e)

    const numericValue = parseCurrencyValue(displayText)
    const formatted = numericValue !== null ? formatCurrencyDisplay(numericValue, formatOpts) : ''
    const values: CurrencyValues = { rawText: formatted, displayValue: formatted, numericValue }

    const overwrite = onCurrencyChange?.(values)
    const nextText = typeof overwrite === 'string' ? overwrite : formatted

    setDisplayText(nextText)
    setFormValue(numericValue)
    triggerValidation(numericValue)

    userActionsCtx?.reportFieldActivity(
      id,
      interaction.getInteractionState(),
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
          name={id}
          type="text"
          className="sform-input"
          inputMode="decimal"
          autoComplete="transaction-amount"
          required={required}
          aria-required={required}
          aria-label={ariaLabel}
          aria-describedby={`${id}-error`}
          value={displayText}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          onAnimationStart={handleAnimationStart}
          style={{
            ...inputRest.style,
            ...(fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
          {...inputRest}
        />
      </div>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
