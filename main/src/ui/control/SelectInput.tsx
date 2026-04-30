import React from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useFormField } from '../../hooks/useFormField'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { Options } from './Options'
import { InlineError } from '../errors/InlineError'
import type { OptionItem } from '../../types'
import { joinClasses } from '../../utils/class'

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
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()

  // FUTURE: onFocus also triggers options DOM exposure via useInteractionCheck state.

  const handleFocus: React.FocusEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onChange(e)
    setFormValue(e.currentTarget.value)
    externalOnChange?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLSelectElement> = (e) => {
    interaction.handlers.onBlur(e)
    triggerValidation(e.currentTarget.value)
    userActionsCtx?.reportFieldActivity(id, {
      hasCompletedInteraction: interaction.hasCompletedInteraction,
      allTrusted: interaction.allTrusted,
    })
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field', className)}>
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {/*
       * FUTURE SECURITY: Options are withheld from the DOM on mount. They will
       * be injected only on a user-triggered onFocus/onClick via useInteractionCheck.
       * At that point each option value will be encrypted; the real value is
       * recovered only via user-triggered onChange through useSecureSubmit.
       */}
      <select
        id={id}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        defaultValue={placeholder ? '' : undefined}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        {...selectRest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        <Options mode="select" options={options} />
      </select>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}
