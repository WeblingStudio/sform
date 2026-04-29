import React from 'react'

interface AddressInputProps extends React.FieldsetHTMLAttributes<HTMLFieldSetElement> {
  id: string
  legend?: string
  className?: string
  required?: boolean
  // FUTURE: sub-field errors driven by FormErrorsContext using keys
  // `${id}-street`, `${id}-city`, `${id}-state`, `${id}-postal`, `${id}-country`
}

export function AddressInput({ id, legend = 'Address', className, required, ...rest }: AddressInputProps) {
  const errorId = `${id}-error`

  // `required` is not a valid <fieldset> attribute — applied to each required sub-input individually
  return (
    <fieldset
      id={id}
      className={['sform-field sform-field--address', className].filter(Boolean).join(' ')}
      aria-describedby={errorId}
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
        <span id={`${id}-street-error`} className="sform-error-slot" aria-live="polite" />
      </div>

      <div className="sform-address-row">
        <label htmlFor={`${id}-street2`}>Apt, suite, unit <span className="sform-optional">(optional)</span></label>
        <input
          type="text"
          id={`${id}-street2`}
          autoComplete="address-line2"
          aria-describedby={`${id}-street2-error`}
        />
        <span id={`${id}-street2-error`} className="sform-error-slot" aria-live="polite" />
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
        <span id={`${id}-city-error`} className="sform-error-slot" aria-live="polite" />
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
        <span id={`${id}-state-error`} className="sform-error-slot" aria-live="polite" />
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
        <span id={`${id}-postal-error`} className="sform-error-slot" aria-live="polite" />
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
        <span id={`${id}-country-error`} className="sform-error-slot" aria-live="polite" />
      </div>

      {/* Group-level error for fieldset-wide validation (e.g. address not found) */}
      {/* FUTURE: <InlineError id={errorId} fieldId={id} /> */}
      <span id={errorId} className="sform-error-slot" aria-live="polite" />
    </fieldset>
  )
}
