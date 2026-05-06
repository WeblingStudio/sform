import { useCallback, useMemo, useRef, useState } from 'react'
import type { FormErrorsConfig, FormValues, ValidationEntry } from '../types'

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
  // Static errorsConfig merged with dynamically registered field rules.
  // Static entries override dynamic ones. Passed to useSecureSubmit so the
  // interaction-completeness check covers auto-required fields too.
  mergedConfig: FormErrorsConfig
  // Called by useFormField on mount/unmount. Tracks which fields are currently
  // in the DOM so validateAll and getErrorEntries automatically exclude fields
  // hidden inside ConditionalSections.
  // entries is optional — omit when the field has no dynamic rules (e.g. no required prop)
  // so that fields without rules don't cause extra dynamicConfig re-renders.
  registerDynamicField: (fieldId: string, entries?: ValidationEntry[]) => void
  deregisterDynamicField: (fieldId: string) => void
}

export function useFormValidation(config: FormErrorsConfig): FormValidationResult {
  const [errors, setErrors] = useState<Record<string, FieldError | null>>({})
  const [dynamicConfig, setDynamicConfig] = useState<FormErrorsConfig>({})

  // Tracks which field components are currently mounted. A ref (not state) so
  // validateAll can read it synchronously without triggering renders on mount/unmount.
  const mountedFieldsRef = useRef(new Set<string>())

  // Static config takes precedence — explicit errorsConfig overrides auto-required rules.
  const mergedConfig = useMemo(
    () => ({ ...dynamicConfig, ...config }),
    [dynamicConfig, config]
  )

  const registerDynamicField = useCallback((fieldId: string, entries?: ValidationEntry[]) => {
    mountedFieldsRef.current.add(fieldId)
    if (entries?.length) {
      setDynamicConfig((prev) => ({ ...prev, [fieldId]: entries }))
    }
  }, [])

  const deregisterDynamicField = useCallback((fieldId: string) => {
    mountedFieldsRef.current.delete(fieldId)
    setErrors((prev) => {
      if (prev[fieldId] == null) return prev
      return { ...prev, [fieldId]: null }
    })
    setDynamicConfig((prev) => {
      if (!(fieldId in prev)) return prev
      const { [fieldId]: _removed, ...rest } = prev
      return rest
    })
  }, [])

  const runField = useCallback(
    (fieldId: string, value: unknown, formValues: FormValues): FieldError | null => {
      const rules = mergedConfig[fieldId]
      if (!rules?.length) return null

      for (const rule of rules) {
        const message = rule.validate(value, formValues)
        if (message !== null) {
          return { message, label: rule.label }
        }
      }
      return null
    },
    [mergedConfig]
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

      for (const fieldId of Object.keys(mergedConfig)) {
        if (!mountedFieldsRef.current.has(fieldId)) continue
        const error = runField(fieldId, formValues[fieldId] ?? '', formValues)
        next[fieldId] = error
        if (error) clean = false
      }

      setErrors(next)
      return clean
    },
    [mergedConfig, runField]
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
      Object.keys(mergedConfig)
        .filter((fieldId) => errors[fieldId] != null)
        .map((fieldId) => ({ fieldId, label: errors[fieldId]!.label })),
    [mergedConfig, errors]
  )

  const hasErrors = useMemo(
    () => Object.values(errors).some((e) => e !== null),
    [errors]
  )

  return useMemo(
    () => ({
      errors, hasErrors, validate, validateAll, clearError, clearAll,
      getInlineError, getErrorEntries, mergedConfig, registerDynamicField, deregisterDynamicField,
    }),
    [errors, hasErrors, validate, validateAll, clearError, clearAll,
      getInlineError, getErrorEntries, mergedConfig, registerDynamicField, deregisterDynamicField]
  )
}
