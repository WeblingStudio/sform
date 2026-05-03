import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEntryDuration } from '../../hooks/useEntryDuration'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  error?: string | null
  // type defaults to 'text'; pass 'email', 'tel', 'url', 'search', 'password' as needed
}

export function TextInput({ id, label, className, required, error, type = 'text', ...rest }: TextInputProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

  const interaction = useInteractionCheck()
  const duration = useEntryDuration()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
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
    <div className={joinClasses('sform-field', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        {...inputRest}
      />
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
