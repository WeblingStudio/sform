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

interface RadioInputProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'> {
  id: string
  legend: string
  options: OptionItem[]
  className?: string
  required?: boolean
  // Accepts real option values — tokens are managed internally. Controlled
  // consumers can store the value from onChange without knowing about tokens.
  value?: string
  onChange?: React.ChangeEventHandler<HTMLInputElement>
  error?: string | null
}

export function RadioInput({ id, legend, options, className, required, value, onChange, error, ...rest }: RadioInputProps) {
  const { onFocus: externalOnFocus, onBlur: externalOnBlur, ...fieldsetRest } = rest

  // useInteractionCheck on the fieldset: onFocus/onBlur bubble up from the child
  // radio inputs, and onChange is wrapped below before threading into Options.
  const interaction = useInteractionCheck<HTMLFieldSetElement>()
  const { encryptedOptions, decryptTrusted, encryptToToken } = useEncryptedOptions(options)
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, { required, label: legend })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  // Tracks the last real value from a trusted selection — used for blur-time
  // validation so the validator never sees a DOM token.
  const lastRealValueRef = useRef<string>('')

  const handleFocus: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onBlur(e)
    triggerValidation(lastRealValueRef.current)
    userActionsCtx?.reportFieldActivity(id, interaction.getInteractionState())
    externalOnBlur?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    // Cast: interaction.handlers.onChange expects HTMLFieldSetElement but the event
    // originates from a child radio input. isTrusted check inside is element-agnostic.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    const realValue = decryptTrusted(e.currentTarget.value, e.nativeEvent.isTrusted)
    if (realValue !== null) {
      lastRealValueRef.current = realValue
      setFormValue(realValue)
      onChange?.(e)
    }
    triggerValidation(realValue)
  }

  // `value` may be a real option value (typical) or a token (if consumer stored
  // the raw onChange event value). encryptToToken handles the real-value case;
  // the ?? fallback passes tokens through as-is so controlled mode works either way.
  const radioValue = value !== undefined ? (encryptToToken(value) ?? value) : undefined

  // `required` is not a valid <fieldset> attribute — applied to inner inputs via Options
  return (
    <fieldset
      id={id}
      name={id}
      className={joinClasses('sform-field sform-field--radio', className)}
      aria-describedby={`${id}-error`}
      aria-required={required}
      onFocus={handleFocus}
      onBlur={handleBlur}
      style={{
        ...fieldsetRest.style,
        ...(fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
      }}
      {...fieldsetRest}
    >
      <legend>
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>
      <Options
        mode="radio"
        options={encryptedOptions}
        name={id}
        radioGroupId={id}
        radioValue={radioValue}
        onChange={handleChange}
      />
      <InlineError fieldId={id} error={fieldError} />
    </fieldset>
  )
}
