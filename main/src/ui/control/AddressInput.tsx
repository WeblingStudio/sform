import React from 'react'
import { InlineError } from '../errors/InlineError'

type AddressSubField = 'street' | 'street2' | 'city' | 'state' | 'postal' | 'country'

interface AddressInputProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  id: string
  legend?: string
  className?: string
  required?: boolean
  // Keyed by sub-field name. FormErrorsContext will populate this using keys
  // `${id}-street`, `${id}-city`, etc. — pass the full errors map and
  // AddressInput extracts its own sub-field errors.
  errors?: Partial<Record<AddressSubField, string | null>>
}

export function AddressInput({ id, legend = 'Address', className, required, errors = {}, ...rest }: AddressInputProps) {
  // `required` is not a valid <fieldset> attribute — applied to each required sub-input individually
  return (
    <fieldset
      id={id}
      className={['sform-field sform-field--address', className].filter(Boolean).join(' ')}
      aria-describedby={`${id}-error`}
      {...rest}
    >
      <legend>
        {legend}
        {required && <span aria-hidden="true"> *</span>}
      </legend>

      <div className="sform-address-row">
        <label htmlFor={`${id}-street`}>Street address</label>
        <input
          type="text"
          id={`${id}-street`}
          autoComplete="address-line1"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-street-error`}
        />
        <InlineError fieldId={`${id}-street`} error={errors.street} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-street2`}>Apt, suite, unit <span className="sform-optional">(optional)</span></label>
        <input
          type="text"
          id={`${id}-street2`}
          autoComplete="address-line2"
          aria-describedby={`${id}-street2-error`}
        />
        <InlineError fieldId={`${id}-street2`} error={errors.street2} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-city`}>City</label>
        <input
          type="text"
          id={`${id}-city`}
          autoComplete="address-level2"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-city-error`}
        />
        <InlineError fieldId={`${id}-city`} error={errors.city} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-state`}>State / Province</label>
        <input
          type="text"
          id={`${id}-state`}
          autoComplete="address-level1"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-state-error`}
        />
        <InlineError fieldId={`${id}-state`} error={errors.state} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-postal`}>Postal / ZIP code</label>
        <input
          type="text"
          id={`${id}-postal`}
          autoComplete="postal-code"
          inputMode="numeric"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-postal-error`}
        />
        <InlineError fieldId={`${id}-postal`} error={errors.postal} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-country`}>Country</label>
        <input
          type="text"
          id={`${id}-country`}
          autoComplete="country-name"
          required={required}
          aria-required={required}
          aria-describedby={`${id}-country-error`}
        />
        <InlineError fieldId={`${id}-country`} error={errors.country} />
      </div>

      {/* Group-level error for fieldset-wide validation (e.g. address not found) */}
      <InlineError fieldId={id} />
    </fieldset>
  )
}
