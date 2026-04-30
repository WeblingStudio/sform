import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useFormField } from '../../hooks/useFormField'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'

interface CheckboxInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  // ReactNode supports inline links inside label text (e.g. terms of service)
  label: React.ReactNode
  className?: string
  error?: string | null
}

export function CheckboxInput({
  id,
  label,
  className,
  required,
  error,
  ...rest
}: CheckboxInputProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

  const interaction = useInteractionCheck()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    // Store as 'true'/'': consistent with validation rules and FormValues (Record<string, string>).
    setFormValue(e.currentTarget.checked ? 'true' : '')
    externalOnChange?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Validation rules treat 'true' as checked and '' as unchecked.
    triggerValidation(e.currentTarget.checked ? 'true' : '')
    userActionsCtx?.reportFieldActivity(id, {
      hasCompletedInteraction: interaction.hasCompletedInteraction,
      allTrusted: interaction.allTrusted,
    })
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field sform-field--checkbox', className)}>
      <input
        type="checkbox"
        id={id}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        {...inputRest}
      />
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
