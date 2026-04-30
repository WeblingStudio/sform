import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useFormField } from '../../hooks/useFormField'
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
  value?: string
  onChange?: React.ChangeEventHandler<HTMLInputElement>
  error?: string | null
}

export function RadioInput({ id, legend, options, className, required, value, onChange, error, ...rest }: RadioInputProps) {
  const { onFocus: externalOnFocus, onBlur: externalOnBlur, ...fieldsetRest } = rest

  // useInteractionCheck on the fieldset: onFocus/onBlur bubble up from the child
  // radio inputs, and onChange is wrapped below before threading into Options.
  const interaction = useInteractionCheck<HTMLFieldSetElement>()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()

  const handleFocus: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Fieldset has no .value — use the controlled value prop. '' when nothing selected
    // triggers required validation rules.
    triggerValidation(value ?? '')
    userActionsCtx?.reportFieldActivity(id, {
      hasCompletedInteraction: interaction.hasCompletedInteraction,
      allTrusted: interaction.allTrusted,
    })
    externalOnBlur?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    // Cast: interaction.handlers.onChange expects HTMLFieldSetElement but the event
    // originates from a child radio input. isTrusted check inside is element-agnostic.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    setFormValue(e.currentTarget.value)
    onChange?.(e)
  }

  // `required` is not a valid <fieldset> attribute — applied to inner inputs via Options
  return (
    <fieldset
      id={id}
      className={joinClasses('sform-field sform-field--radio', className)}
      aria-describedby={`${id}-error`}
      aria-required={required}
      onFocus={handleFocus}
      onBlur={handleBlur}
      {...fieldsetRest}
    >
      <legend>
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>
      {/*
       * FUTURE SECURITY: Options are withheld from the DOM on mount. They will
       * be injected only on a user-triggered interaction via useInteractionCheck.
       * At that point each option value will be encrypted; the real value is
       * recovered only via user-triggered onChange through useSecureSubmit.
       */}
      <Options
        mode="radio"
        options={options}
        name={id}
        radioGroupId={id}
        radioValue={value}
        onChange={handleChange}
      />
      <InlineError fieldId={id} error={fieldError} />
    </fieldset>
  )
}
