import React, { useCallback, useState } from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'

// type is intentionally omitted — it is managed internally by the show/hide toggle.
interface PasswordInputProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  id: string
  label: string
  className?: string
  error?: string | null
}

export function PasswordInput({ id, label, className, required, error, ...rest }: PasswordInputProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

  const [isVisible, setIsVisible] = useState(false)

  // useEntryDuration is intentionally omitted. Password managers fill fields at machine
  // speed, which would trip isSuspiciousEver and silently block submission for legitimate users.
  const interaction = useInteractionCheck()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, { required, label })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    setFormValue(e.currentTarget.value)
    triggerValidation(e.currentTarget.value)
    externalOnChange?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    triggerValidation(e.currentTarget.value)
    // Duration arg omitted — no useEntryDuration on password fields.
    userActionsCtx?.reportFieldActivity(id, interaction.getInteractionState())
    externalOnBlur?.(e)
  }

  const toggleVisibility = useCallback(() => setIsVisible((v) => !v), [])

  return (
    <div className={joinClasses('sform-field', 'sform-field--password', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <div className="sform-password-wrapper">
        <input
          id={id}
          name={id}
          type={isVisible ? 'text' : 'password'}
          className="sform-input"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-error`}
          onFocus={handleFocus}
          onChange={handleChange}
          onBlur={handleBlur}
          style={{
            ...inputRest.style,
            ...(fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
          {...inputRest}
        />
        <button
          type="button"
          className="sform-password-toggle"
          onClick={toggleVisibility}
          aria-label={isVisible ? 'Hide password' : 'Show password'}
          aria-controls={id}
        >
          <span className={joinClasses('sform-password-toggle-icon', isVisible && 'sform-password-toggle-icon--visible')} aria-hidden="true" />
        </button>
      </div>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
