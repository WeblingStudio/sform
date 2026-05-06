import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEntryDuration } from '../../hooks/useEntryDuration'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'
import { AUTOFILL_ANIMATION_NAME } from '../../utils/autofill'

interface TextInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  className?: string
  error?: string | null
  // type defaults to 'text'; pass 'email', 'tel', 'url', or 'search' as needed
  // For password fields use <PasswordInput> — it skips keystroke timing to avoid flagging password managers
}

export function TextInput({ id, label, className, required, error, type = 'text', ...rest }: TextInputProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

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
    setFormValue(e.currentTarget.value)
    triggerValidation(e.currentTarget.value)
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
