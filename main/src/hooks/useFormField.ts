import { useCallback, useEffect } from 'react'
import { useFormErrorsContext } from '../context/FormErrorsContext'
import { useFormProgressContext } from '../context/FormProgressContext'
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
  const progressCtx = useFormProgressContext()

  useEffect(() => {
    if (ctx === null) return
    const entries = (options?.required && options?.label)
      ? [{ label: options.label, validate: requiredField() }]
      : undefined
    ctx.registerDynamicField(fieldId, entries)
    return () => { ctx.deregisterDynamicField(fieldId) }
  }, [options?.required, options?.label, fieldId, ctx?.registerDynamicField, ctx?.deregisterDynamicField])

  // Context is authoritative once a <Form> is present. Prop is fallback for standalone use.
  const fieldError = ctx !== null ? ctx.getInlineError(fieldId) : (propError ?? null)

  const triggerValidation = useCallback(
    (value: unknown) => {
      if (ctx === null) return
      // Always validate in blur mode.
      // In submit/page mode, validate eagerly once errors are already visible — either
      // after the first submit attempt or after a failed page navigation attempt.
      const errorsVisible = ctx.hasSubmitted || !!progressCtx?.hasAttemptedPageNavigation
      if (ctx.inlineMode !== 'blur' && !errorsVisible) return
      ctx.validate(fieldId, value, ctx.formValues)
    },
    [ctx, fieldId, progressCtx]
  )

  const setFormValue = useCallback(
    (value: unknown) => {
      ctx?.setFormValue(fieldId, value)
    },
    [ctx, fieldId]
  )

  return { fieldError, triggerValidation, setFormValue }
}
