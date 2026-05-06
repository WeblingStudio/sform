import type { OptionItem, ValidationFn } from '../types'

/**
 * Returns a ValidationFn that confirms the value is one of the provided options.
 * Use with SelectInput and RadioInput as a defense-in-depth check. FormValues
 * always receives real option values (never tokens), so this comparison is reliable.
 */
export function oneOf(options: OptionItem[], message?: string): ValidationFn {
  const validValues = new Set(options.map((o) => o.value))
  return (value) => {
    if (typeof value === 'string' && validValues.has(value)) return null
    return message ?? 'Please select a valid option.'
  }
}

/** Returns a ValidationFn that confirms every selected value is in the provided options.
 * Use with CheckboxGroup. An empty selection passes this check. Combine with
 * requireAtLeastOne to also enforce a minimum selection.
 */
export function subsetOf(options: OptionItem[], message?: string): ValidationFn {
  const validValues = new Set(options.map((o) => o.value))
  return (value) => {
    if (Array.isArray(value) && value.every((v) => typeof v === 'string' && validValues.has(v))) return null
    return message ?? 'One or more selections are invalid.'
  }
}

/** Returns a ValidationFn that requires a non-empty value.
 * Use with TextInput, DateInput, CurrencyInput, SelectInput, RadioInput, and CheckboxSingle.
 * For CheckboxGroup, use requireAtLeastOne. It carries the right default message and
 * the required prop should not be used on the fieldset directly (see CLAUDE.md).
 */
export function requiredField(message?: string): ValidationFn {
  return (value) => {
    if (Array.isArray(value) && value.length > 0) return null
    if (typeof value === 'string' && value.trim() !== '') return null
    return message ?? 'This field is required.'
  }
}

/** Returns a ValidationFn that requires at least one item to be selected.
 * Use with CheckboxGroup (value is string[]). Also handles string fields
 * where a non-empty value signals completion (e.g. CheckboxSingle stores 'true').
 */
export function requireAtLeastOne(message?: string): ValidationFn {
  return (value) => {
    if (Array.isArray(value) && value.length > 0) return null
    if (typeof value === 'string' && value.trim() !== '') return null
    return message ?? 'At least one selection is required.'
  }
}
