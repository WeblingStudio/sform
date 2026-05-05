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
      // 'submit': validation runs on validateAll() during form submit only.
      // 'page': same no-op here — FUTURE: FormProgressContext will call validateAll
      // for current-page fields when the user advances to the next page.
      if (ctx.inlineMode !== 'blur') return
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
