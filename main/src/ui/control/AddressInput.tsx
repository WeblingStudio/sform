import React from 'react'
import { useFormField, type UseFormFieldResult } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'

type AddressSubField = 'street' | 'street2' | 'city' | 'state' | 'postal' | 'country'

interface AddressInputProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  id: string
  legend?: string
  className?: string
  required?: boolean
  // Keyed by sub-field name. FormErrorsContext populates errors using keys
  // `${id}-street`, `${id}-city`, etc. The prop serves as a fallback for
  // standalone use outside a <Form>.
  errors?: Partial<Record<AddressSubField, string | null>>
}

export function AddressInput({ id, legend = 'Address', className, required, errors = {}, ...rest }: AddressInputProps) {
  usePageFieldRegistration(id)
  const streetField  = useFormField(`${id}-street`,  errors.street)
  const street2Field = useFormField(`${id}-street2`, errors.street2)
  const cityField    = useFormField(`${id}-city`,    errors.city)
  const stateField   = useFormField(`${id}-state`,   errors.state)
  const postalField  = useFormField(`${id}-postal`,  errors.postal)
  const countryField = useFormField(`${id}-country`, errors.country)

  const handleChange = (field: UseFormFieldResult, e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.currentTarget.value
    field.setFormValue(value)
    field.triggerValidation(value)
  }

  // `required` is not a valid <fieldset> attribute — applied to each required sub-input individually
  return (
    <fieldset
      id={id}
      name={id}
      className={joinClasses('sform-field sform-field--address', className)}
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
          onChange={(e) => handleChange(streetField, e)}
          onBlur={(e) => streetField.triggerValidation(e.currentTarget.value)}
          style={{
            ...(streetField.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-street`} error={streetField.fieldError} />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-street2`}>Apt, suite, unit <span className="sform-optional">(optional)</span></label>
        <input
          type="text"
          id={`${id}-street2`}
          autoComplete="address-line2"
          aria-describedby={`${id}-street2-error`}
          onChange={(e) => handleChange(street2Field, e)}
          onBlur={(e) => street2Field.triggerValidation(e.currentTarget.value)}
          style={{
            ...(street2Field.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-street2`} error={street2Field.fieldError} />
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
          onChange={(e) => handleChange(cityField, e)}
          onBlur={(e) => cityField.triggerValidation(e.currentTarget.value)}
          style={{
            ...(cityField.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-city`} error={cityField.fieldError} />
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
          onChange={(e) => handleChange(stateField, e)}
          onBlur={(e) => stateField.triggerValidation(e.currentTarget.value)}
          style={{
            ...(stateField.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-state`} error={stateField.fieldError} />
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
          onChange={(e) => handleChange(postalField, e)}
          onBlur={(e) => postalField.triggerValidation(e.currentTarget.value)}
          style={{
            ...(postalField.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-postal`} error={postalField.fieldError} />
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
          onChange={(e) => handleChange(countryField, e)}
          onBlur={(e) => countryField.triggerValidation(e.currentTarget.value)}
          style={{
            ...(countryField.fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
          }}
        />
        <InlineError fieldId={`${id}-country`} error={countryField.fieldError} />
      </div>

      {/* Group-level error for fieldset-wide validation (e.g. address not found) */}
      <InlineError fieldId={id} />
    </fieldset>
  )
}
