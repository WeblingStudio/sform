import React, { useRef } from 'react'
import { useInteractionCheck } from '../../hooks/useInteractionCheck'
import { useEncryptedOptions } from '../../hooks/useEncryptedOptions'
import { useFormField } from '../../hooks/useFormField'
import { usePageFieldRegistration } from '../../hooks/usePageFieldRegistration'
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
  // Accepts real option values — tokens are managed internally.
  values?: string[]
  onChange?: (selected: string[]) => void
  label?: never
  className?: string
  required?: boolean
  error?: string | null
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
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error, {
    required,
    label: typeof label === 'string' ? label : undefined,
  })
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  const handleFocus: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onChange(e)
    // Store as 'true'/'': consistent with validation rules and FormValues (Record<string, unknown>).
    setFormValue(e.currentTarget.checked ? 'true' : '')
    externalOnChange?.(e)
    triggerValidation(e.currentTarget.checked ? 'true' : '')
  }

  const handleBlur: React.FocusEventHandler<HTMLInputElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Validation rules treat 'true' as checked and '' as unchecked.
    triggerValidation(e.currentTarget.checked ? 'true' : '')
    userActionsCtx?.reportFieldActivity(id, interaction.getInteractionState())
    externalOnBlur?.(e)
  }

  return (
    <div
      className={joinClasses('sform-field sform-field--checkbox', className)}
      aria-describedby={`${id}-error`}
      aria-required={required}
      style={{
        ...(fieldError ? { borderColor: 'var(--sform-color-error)' } : {}),
      }}
    >
      <input
        type="checkbox"
        id={id}
        name={id}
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

  // useInteractionCheck on the fieldset: focus/blur/change bubble up from child checkboxes.
  const interaction = useInteractionCheck<HTMLFieldSetElement>()
  const { encryptedOptions, decryptTrusted } = useEncryptedOptions(options)
  const { fieldError, triggerValidation, setFormValue } = useFormField(id, error)
  const userActionsCtx = useUserActionsContext()
  usePageFieldRegistration(id)

  // Tracks real selected values from trusted interactions. DOM reads are avoided
  // entirely since checked input values are opaque tokens post-encryption.
  const realSelectedRef = useRef<string[]>(values ?? [])

  const handleFocus: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onFocus(e)
    externalOnFocus?.(e)
  }

  const handleChange: React.ChangeEventHandler<HTMLInputElement> = (e) => {
    // Cast: interaction.handlers.onChange expects HTMLFieldSetElement but the event
    // originates from a child checkbox input. isTrusted check inside is element-agnostic.
    interaction.handlers.onChange(e as unknown as React.ChangeEvent<HTMLFieldSetElement>)
    const realValue = decryptTrusted(e.currentTarget.value, e.nativeEvent.isTrusted)
    if (realValue === null) return
    const isChecked = e.currentTarget.checked
    const newRealValues = isChecked
      ? [...realSelectedRef.current, realValue]
      : realSelectedRef.current.filter((v) => v !== realValue)
    realSelectedRef.current = newRealValues
    setFormValue(newRealValues)
    externalOnChange?.(newRealValues)
    triggerValidation(newRealValues)
  }

  const handleBlur: React.FocusEventHandler<HTMLFieldSetElement> = (e) => {
    interaction.handlers.onBlur(e)
    // Skip when focus moves to another option within the group — only validate on group exit.
    if (e.currentTarget.contains(e.relatedTarget as Node)) return
    triggerValidation(realSelectedRef.current)
    userActionsCtx?.reportFieldActivity(id, interaction.getInteractionState())
    externalOnBlur?.(e)
  }

  // `required` is not a valid <fieldset> attribute — applied to inner inputs only.
  return (
    <fieldset
      id={id}
      name={id}
      className={joinClasses('sform-field sform-field--checkbox-group', className)}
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
      {options.map((realOpt, i) => {
        // encryptedOptions is derived from options so indices always align.
        const encOpt = encryptedOptions[i]!
        const optionId = `${id}-${i}`
        // values holds real option values; compare against realOpt since encOpt.value is a token.
        const isChecked = values !== undefined ? values.includes(realOpt.value) : undefined
        return (
          <div key={realOpt.value} className="sform-checkbox-option">
            <input
              type="checkbox"
              id={optionId}
              name={id}
              value={encOpt.value}
              disabled={realOpt.disabled}
              checked={isChecked}
              onChange={handleChange}
            />
            <label htmlFor={optionId}>{realOpt.label}</label>
          </div>
        )
      })}
      <InlineError fieldId={id} error={fieldError} />
    </fieldset>
  )
}

type MultipleProp = Pick<CheckboxGroupProps, 'options'>
type SingleProp = Pick<CheckboxSingleProps, 'options'>

export function CheckboxInput<
  T extends SingleProp | MultipleProp,
  P extends (T extends MultipleProp ? CheckboxGroupProps : CheckboxSingleProps)
>(props: P) {
  if (props.options) {
    return <CheckboxGroup {...(props as CheckboxGroupProps)} />
  }
  return <CheckboxSingle {...(props as CheckboxSingleProps)} />
}
