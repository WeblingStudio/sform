import { useCallback, useMemo, useState } from 'react'
import type { FormErrorsConfig, FormValues } from '../types'

// A single field's active error. Carries both the inline message (from callback)
// and the list label (from ValidationEntry) so consumers don't need to re-derive either.
export interface FieldError {
  message: string  // returned by the callback, displayed by InlineError
  label: string    // from ValidationEntry.label, linked by ErrorList / ErrorRefLink
}

export interface FormValidationResult {
  // Current error state per field. null means the field has no active error.
  errors: Record<string, FieldError | null>
  // True if any field currently has an active error.
  hasErrors: boolean
  // Validate a single field — call on blur. Accepts optional formValues so
  // cross-field rules (e.g. confirm password) have access to sibling values.
  validate: (fieldId: string, value: unknown, formValues?: FormValues) => FieldError | null
  // Validate every configured field at once, call on submit attempt.
  // Returns true if all fields pass (safe to submit).
  validateAll: (formValues: FormValues) => boolean
  // Clear the error for a single field (e.g. when the user starts re-typing).
  clearError: (fieldId: string) => void
  // Reset all error state (e.g. after a successful submission).
  clearAll: () => void
  // Convenience accessor for InlineError: returns the message string or null.
  getInlineError: (fieldId: string) => string | null
  // Convenience accessor for ErrorList: returns all fields with active errors
  // in the order they appear in the config.
  getErrorEntries: () => Array<{ fieldId: string; label: string }>
}

export function useFormValidation(config: FormErrorsConfig): FormValidationResult {
  const [errors, setErrors] = useState<Record<string, FieldError | null>>({})

  const runField = useCallback(
    (fieldId: string, value: unknown, formValues: FormValues): FieldError | null => {
      const rules = config[fieldId]
      if (!rules?.length) return null

      for (const rule of rules) {
        const message = rule.validate(value, formValues)
        if (message !== null) {
          return { message, label: rule.label }
        }
      }
      return null
    },
    [config]
  )

  const validate = useCallback(
    (fieldId: string, value: unknown, formValues: FormValues = {}): FieldError | null => {
      const error = runField(fieldId, value, formValues)
      setErrors((prev) => ({ ...prev, [fieldId]: error }))
      return error
    },
    [runField]
  )

  const validateAll = useCallback(
    (formValues: FormValues): boolean => {
      const next: Record<string, FieldError | null> = {}
      let clean = true

      for (const fieldId of Object.keys(config)) {
        const error = runField(fieldId, formValues[fieldId] ?? '', formValues)
        next[fieldId] = error
        if (error) clean = false
      }

      setErrors(next)
      return clean
    },
    [config, runField]
  )

  const clearError = useCallback((fieldId: string) => {
    setErrors((prev) => ({ ...prev, [fieldId]: null }))
  }, [])

  const clearAll = useCallback(() => setErrors({}), [])

  const getInlineError = useCallback(
    (fieldId: string): string | null => errors[fieldId]?.message ?? null,
    [errors]
  )

  const getErrorEntries = useCallback(
    (): Array<{ fieldId: string; label: string }> =>
      Object.keys(config)
        .filter((fieldId) => errors[fieldId] != null)
        .map((fieldId) => ({ fieldId, label: errors[fieldId]!.label })),
    [config, errors]
  )

  const hasErrors = useMemo(
    () => Object.values(errors).some((e) => e !== null),
    [errors]
  )

  return useMemo(
    () => ({ errors, hasErrors, validate, validateAll, clearError, clearAll, getInlineError, getErrorEntries }),
    [errors, hasErrors, validate, validateAll, clearError, clearAll, getInlineError, getErrorEntries]
  )
}
