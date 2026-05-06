import React, { useRef } from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEncryptedOptions } from '../../hooks/useEncryptedOptions'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { Options } from './Options'
import { InlineError } from '../errors/InlineError'
import type { OptionItem } from '../../types'
import { joinClasses } from '../../utils/class'
import { AUTOFILL_ANIMATION_NAME } from '../../utils/autofill'

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  options: OptionItem[]
  className?: string
  placeholder?: string
  error?: string | null
}

export function SelectInput({ id, label, options, className, required, placeholder, error, ...rest }: SelectInputProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...selectRest } = rest

  const interaction = useInteractionCheck<HTMLSelectElement>()
  const { encryptedOptions, decryptTrusted } = useEncryptedOptions(options)
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, { required, label })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  // Tracks the last real value from a trusted selection — used for blur-time
  // validation so the validator never sees a DOM token.
  const lastRealValueRef = useRef<string>('')

  const handleFocus: React.FocusEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onChange(e)
    const realValue = decryptTrusted(e.currentTarget.value, e.nativeEvent.isTrusted)
    if (realValue !== null) {
      lastRealValueRef.current = realValue
      setFormValue(realValue)
      externalOnChange?.(e)
    }
    triggerValidation(realValue)
  }

  const handleAnimationStart: React.AnimationEventHandler<HTMLSelectElement> = (e) => {
    if (e.animationName === AUTOFILL_ANIMATION_NAME) {
      handleChange(e as unknown as React.ChangeEvent<HTMLSelectElement>)
      userActionsCtx?.reportFieldActivity(id, { hasCompletedInteraction: true, allTrusted: true })
    }
  }

  const handleBlur: React.FocusEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onBlur(e)
    triggerValidation(lastRealValueRef.current)
    userActionsCtx?.reportFieldActivity(id, interaction.getInteractionState())
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <select
        id={id}
        name={id}
        className="sform-select"
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        defaultValue={placeholder ? '' : undefined}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        onAnimationStart={handleAnimationStart}
        style={{
          ...selectRest.style,
          ...(fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
        }}
        {...selectRest}
      >
        {interaction.hasReceivedFocus && (
          <>
            {placeholder && (
              <option value="" disabled>
                {placeholder}
              </option>
            )}
            <Options mode="select" options={encryptedOptions} />
          </>
        )}
      </select>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
