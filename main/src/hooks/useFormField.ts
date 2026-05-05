import { useCallback, useEffect } from 'react'
import { useFormErrorsContext } from '../context/FormErrorsContext'
import { requiredField } from '../utils/validation'

export interface UseFormFieldResult {
  fieldError: string | null
  triggerValidation: (value: unknown) => void
  setFormValue: (value: unknown) => void
}

interface UseFormFieldOptions {
  required?: boolean
  label?: string
}

export function useFormField(fieldId: string, propError?: string | null, options?: UseFormFieldOptions): UseFormFieldResult {
  const ctx = useFormErrorsContext()

  useEffect(() => {
    if (!options?.required || !options?.label || ctx === null) return
    ctx.registerDynamicField(fieldId, [{ label: options.label, validate: requiredField() }])
    return () => { ctx.deregisterDynamicField(fieldId) }
  }, [options?.required, options?.label, fieldId, ctx?.registerDynamicField, ctx?.deregisterDynamicField])

  // Context is authoritative once a <Form> is present. Prop is fallback for standalone use.
  const fieldError = ctx !== null ? ctx.getInlineError(fieldId) : (propError ?? null)

  const triggerValidation = useCallback(
    (value: unknown) => {
      if (ctx === null) return
      // Always validate in blur mode.
      // In submit/page mode, validate only after the first submit attempt — errors are
      // already visible, so they should clear eagerly as the user corrects each field
      // (including via browser autofill, which may not trigger a blur event).
      if (ctx.inlineMode !== 'blur' && !ctx.hasSubmitted) return
      ctx.validate(fieldId, value, ctx.formValues)
    },
    [ctx, fieldId]
  )

  const setFormValue = useCallback(
    (value: unknown) => {
      ctx?.setFormValue(fieldId, value)
    },
    [ctx, fieldId]
  )

  return { fieldError, triggerValidation, setFormValue }
}
