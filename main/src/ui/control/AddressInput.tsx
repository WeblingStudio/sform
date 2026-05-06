import React from 'react'
import { useFormField, type UseFormFieldResult } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'
import { AUTOFILL_ANIMATION_NAME } from '../../utils/autofill'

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
  const { onFocus: externalOnFocus, onBlur: externalOnBlur, ...fieldsetRest } = rest

  // Single shared interaction check for the whole fieldset — focus/blur/change bubble
  // up from child inputs. On fieldset exit, each sub-field ID is reported individually
  // so useSecureSubmit can look them up by their errorsConfig keys.
  const interaction = useInteractionCheck<HTMLFieldSetElement>()
  const userActionsCtx = useUserActionsContext()

  usePageFieldRegistration(id)
  const streetField  = useFormField(`${id}-street`,  errors.street)
  const street2Field = useFormField(`${id}-street2`, errors.street2)
  const cityField    = useFormField(`${id}-city`,    errors.city)
  const stateField   = useFormField(`${id}-state`,   errors.state)
  const postalField  = useFormField(`${id}-postal`,  errors.postal)
  const countryField = useFormField(`${id}-country`, errors.country)

  const subFieldIds = [
    `${id}-street`, `${id}-street2`, `${id}-city`,
    `${id}-state`,  `${id}-postal`,  `${id}-country`,
  ]

  const handleFocus: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Skip when focus moves between sub-fields — only report on group exit.
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    const state = interaction.getInteractionState()
    for (const subFieldId of subFieldIds) {
      userActionsCtx?.reportFieldActivity(subFieldId, state)
    }
    externalOnBlur?.(e)
  }

  const handleChange = (field: UseFormFieldResult, e: React.ChangeEvent<HTMLInputElement>) => {
    // Cast: interaction.handlers.onChange expects HTMLFieldSetElement but the event
    // originates from a child input. isTrusted check inside is element-agnostic.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    const value = e.currentTarget.value
    field.setFormValue(value)
    field.triggerValidation(value)
  }

  const handleAnimationStart = (field: UseFormFieldResult, e: React.AnimationEvent<HTMLInputElement>) => {
    if (e.animationName !== AUTOFILL_ANIMATION_NAME) return
    // Browser autofill fills all address sub-fields atomically — report all as trusted.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    field.setFormValue(e.currentTarget.value)
    for (const subFieldId of subFieldIds) {
      userActionsCtx?.reportFieldActivity(subFieldId, { hasCompletedInteraction: true, allTrusted: true })
    }
  }

  // `required` is not a valid <fieldset> attribute — applied to each required sub-input individually
  return (
    <fieldset
      id={id}
      name={id}
      className={joinClasses('sform-field sform-field--address', className)}
      aria-describedby={`${id}-error`}
      onFocus={handleFocus}
      onBlur={handleBlur}
      {...fieldsetRest}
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
          className={joinClasses('sform-input', streetField.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(streetField, e)}
          onBlur={(e) => streetField.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(streetField, e)}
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
          className={joinClasses('sform-input', street2Field.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(street2Field, e)}
          onBlur={(e) => street2Field.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(street2Field, e)}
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
          className={joinClasses('sform-input', cityField.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(cityField, e)}
          onBlur={(e) => cityField.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(cityField, e)}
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
          className={joinClasses('sform-input', stateField.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(stateField, e)}
          onBlur={(e) => stateField.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(stateField, e)}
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
          className={joinClasses('sform-input', postalField.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(postalField, e)}
          onBlur={(e) => postalField.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(postalField, e)}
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
          className={joinClasses('sform-input', countryField.fieldError && 'sform-input--error')}
          onChange={(e) => handleChange(countryField, e)}
          onBlur={(e) => countryField.triggerValidation(e.currentTarget.value)}
          onAnimationStart={(e) => handleAnimationStart(countryField, e)}
        />
        <InlineError fieldId={`${id}-country`} error={countryField.fieldError} />
      </div>

      {/* Group-level error for fieldset-wide validation (e.g. address not found) */}
      <InlineError fieldId={id} />
    </fieldset>
  )
}
