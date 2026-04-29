import React from 'react'
import { Options } from './Options'
import { InlineError } from '../errors/InlineError'
import type { OptionItem } from '../../types'

interface RadioInputProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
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
  // `required` is not a valid <fieldset> attribute — applied to inner inputs via Options
  return (
    <fieldset
      id={id}
      className={['sform-field sform-field--radio', className].filter(Boolean).join(' ')}
      aria-describedby={`${id}-error`}
      aria-required={required}
      {...rest}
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
        onChange={onChange}
      />
      <InlineError fieldId={id} error={error} />
    </fieldset>
  )
}
