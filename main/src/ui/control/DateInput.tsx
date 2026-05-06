import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEntryDuration } from '../../hooks/useEntryDuration'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'
import { toISODateString, computeDateValues } from '../../utils/date'
import { AUTOFILL_ANIMATION_NAME } from '../../utils/autofill'
import type { DateValues } from '../../utils/date'

export type { DateValues }

interface DateInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  error?: string | null
  // type defaults to 'date'. minDate/maxDate/onDateChange are designed for type="date".
  // type: 'date' | 'datetime-local' | 'time' | 'month' | 'week'
  // Convenience props — accept a Date object or an ISO string ("YYYY-MM-DD").
  // Take precedence over the standard min/max string attributes if both are provided.
  minDate?: Date | string
  maxDate?: Date | string
  // Called on every change with the parsed date and range-validity flag.
  // Return value is ignored — date inputs need no display-text override.
  onDateChange?: (values: DateValues) => void
}

export function DateInput({
  id,
  label,
  className,
  required,
  error,
  type = 'date',
  minDate,
  maxDate,
  onDateChange,
  ...rest
}: DateInputProps) {
  const {
    onChange: externalOnChange,
    onFocus: externalOnFocus,
    onBlur: externalOnBlur,
    min: minAttr,
    max: maxAttr,
    ...inputRest
  } = rest

  // minDate/maxDate take precedence over raw min/max string attrs.
  // min/max are typed as number | string in InputHTMLAttributes — coerce to string
  // since date input constraints are always "YYYY-MM-DD" strings.
  const effectiveMin = minDate != null ? toISODateString(minDate)
    : minAttr != null ? String(minAttr) : undefined
  const effectiveMax = maxDate != null ? toISODateString(maxDate)
    : maxAttr != null ? String(maxAttr) : undefined

  const interaction = useInteractionCheck()
  const duration = useEntryDuration()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, { required, label })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    duration.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    duration.handlers.onChange(e)
    triggerValidation(e.currentTarget.value)

    const rawValue = e.currentTarget.value
    const values = computeDateValues(rawValue, effectiveMin, effectiveMax)

    setFormValue(rawValue)
    onDateChange?.(values)
    externalOnChange?.(e)
  }

  const handleAnimationStart: React.AnimationEventHandler<HTMLInputElement> = (e) => {
    if (e.animationName === AUTOFILL_ANIMATION_NAME) {
      handleChange(e as unknown as React.ChangeEvent<HTMLInputElement>)
      userActionsCtx?.reportFieldActivity(id, { hasCompletedInteraction: true, allTrusted: true })
    }
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    duration.handlers.onBlur(e)
    triggerValidation(e.currentTarget.value)
    userActionsCtx?.reportFieldActivity(
      id,
      interaction.getInteractionState(),
      { isSuspicious: duration.isSuspicious, changeCount: duration.changeCount, minKeystrokeInterval: duration.minKeystrokeInterval }
    )
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        className="sform-input"
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        min={effectiveMin}
        max={effectiveMax}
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
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
