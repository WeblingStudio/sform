import React from 'react'
import { Options } from './Options'
import { InlineError } from '../errors/InlineError'
import type { OptionItem } from '../../types'

interface SelectInputProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  options: OptionItem[]
  className?: string
  placeholder?: string
  error?: string | null
}

export function SelectInput({ id, label, options, className, required, placeholder, error, ...rest }: SelectInputProps) {
  return (
    <div className={['sform-field', className].filter(Boolean).join(' ')}>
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
        // FUTURE: onFocus triggers options DOM exposure via useInteractionCheck
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        <Options mode="select" options={options} />
      </select>
      <InlineError fieldId={id} error={error} />
    </div>
  )
}
