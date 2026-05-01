import React, { useRef } from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useFormField } from '../../hooks/useFormField'
import { useUserActionsContext } from '../../context/UserActionsContext'
import { InlineError } from '../errors/InlineError'
import { joinClasses } from '../../utils/class'
import type { OptionItem } from '../../types'

interface CheckboxSingleProps extends React.InputHTMLAttributes<HTMLInputElement> {
  id: string
  // ReactNode supports inline links inside label text (e.g. terms of service)
  label: React.ReactNode
  options?: never
  legend?: never
  values?: never
  className?: string
  error?: string | null
  multiple?: false
}

interface CheckboxGroupProps extends Omit<React.FieldsetHTMLAttributes<HTMLFieldSetElement>, 'onChange'>, MultipleProp {
  id: string
  legend: string
  options: OptionItem[]
  // Controlled selected values. Omit for uncontrolled (native HTML checkbox state).
  values?: string[]
  onChange?: (selected: string[]) => void
  label?: never
  className?: string
  required?: boolean
  error?: string | null
}

function getCheckedValues(fieldset: HTMLFieldSetElement): string[] {
  return Array.from(
    fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]:checked')
  ).map((el) => el.value)
}

function CheckboxSingle({
  id,
  label,
  className,
  required,
  error,
  ...rest
}: CheckboxSingleProps) {
  const { onChange: externalOnChange, onFocus: externalOnFocus, onBlur: externalOnBlur, ...inputRest } = rest

  const interaction = useInteractionCheck()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    // Store as 'true'/'': consistent with validation rules and FormValues (Record<string, unknown>).
    setFormValue(e.currentTarget.checked ? 'true' : '')
    externalOnChange?.(e)
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Validation rules treat 'true' as checked and '' as unchecked.
    triggerValidation(e.currentTarget.checked ? 'true' : '')
    userActionsCtx?.reportFieldActivity(id, {
      hasCompletedInteraction: interaction.hasCompletedInteraction,
      allTrusted: interaction.allTrusted,
    })
    externalOnBlur?.(e)
  }

  return (
    <div className={joinClasses('sform-field sform-field--checkbox', className)}>
      <input
        type="checkbox"
        id={id}
        required={required}
        aria-required={required}
        aria-describedby={`${id}-error`}
        onFocus={handleFocus}
        onChange={handleChange}
        onBlur={handleBlur}
        {...inputRest}
      />
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      <InlineError fieldId={id} error={fieldError} />
    </div>
  )
}

function CheckboxGroup({
  id,
  legend,
  options,
  values,
  className,
  required,
  error,
  ...rest
}: CheckboxGroupProps) {
  const { onFocus: externalOnFocus, onBlur: externalOnBlur, onChange: externalOnChange, ...fieldsetRest } = rest

  // Ref used to scope getCheckedValues to this fieldset, avoiding ambiguity with nested fieldsets.
  const fieldsetRef = useRef<HTMLFieldSetElement>(null)

  // useInteractionCheck on the fieldset: focus/blur/change bubble up from child checkboxes.
  const interaction = useInteractionCheck<HTMLFieldSetElement>()
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()

  const handleFocus: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    // Cast: interaction.handlers.onChange expects HTMLFieldSetElement but the event
    // originates from a child checkbox input. isTrusted check inside is element-agnostic.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    const newValues = fieldsetRef.current ? getCheckedValues(fieldsetRef.current) : []
    setFormValue(newValues)
    externalOnChange?.(newValues)
  }

  const handleBlur: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Skip when focus moves to another option within the group — only validate on group exit.
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    const checkedValues = getCheckedValues(e.currentTarget)
    triggerValidation(checkedValues)
    userActionsCtx?.reportFieldActivity(id, {
      hasCompletedInteraction: interaction.hasCompletedInteraction,
      allTrusted: interaction.allTrusted,
    })
    externalOnBlur?.(e)
  }

  // `required` is not a valid <fieldset> attribute — applied to inner inputs only.
  return (
    <fieldset
      ref={fieldsetRef}
      id={id}
      className={joinClasses('sform-field sform-field--checkbox-group', className)}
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
       * FUTURE SECURITY: option values will be encrypted at render time and replaced
       * with opaque tokens, recovered only via user-triggered onChange through useSecureSubmit.
       */}
      {options.map((opt) => {
        const optionId = `${id}-${opt.value}`
        return (
          <div key={opt.value} className="sform-checkbox-option">
            <input
              type="checkbox"
              id={optionId}
              name={id}
              value={opt.value}
              disabled={opt.disabled}
              checked={values !== undefined ? values.includes(opt.value) : undefined}
              onChange={handleChange}
            />
            <label htmlFor={optionId}>{opt.label}</label>
          </div>
        )
      })}
      <InlineError fieldId={id} error={fieldError} />
    </fieldset>
  )
}

type MultipleProp = Pick<CheckboxGroupProps, 'options'>
type SingleProp = Pick<CheckboxSingleProps, 'options'>

/**
 * Renders either a single checkbox or a checkbox group based on the presence of the `options` prop.
 * @param props - If `options` is provided, renders a checkbox group; otherwise, renders a single checkbox.
 * @returns A JSX element representing either a single checkbox or a checkbox group.
 */
export function CheckboxInput<
  T extends SingleProp | MultipleProp,
  P extends (T extends MultipleProp ? CheckboxGroupProps : CheckboxSingleProps)
>(props: P) {
  if (props.options) {
    return <CheckboxGroup {...(props as CheckboxGroupProps)} />
  }
  return <CheckboxSingle {...(props as CheckboxSingleProps)} />
}
