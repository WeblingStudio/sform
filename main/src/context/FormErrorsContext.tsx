import React, { createContext, useContext } from 'react'
import type { FormValidationResult } from '../hooks/useFormValidation'
import type { FormValues } from '../types'

export type InlineMode = 'blur' | 'submit' | 'page'

export interface FormErrorsContextValue extends FormValidationResult {
  inlineMode: InlineMode
  hasSubmitted: boolean
  // Current field values — used to pass formValues to cross-field validation rules on blur.
  formValues: FormValues
  // Updates a single field value in the form state. Called automatically by input
  // components on onChange when inside a <Form formState={...}>.
  setFormValue: (fieldId: string, value: unknown) => void
}

const FormErrorsContext = createContext<FormErrorsContextValue | null>(null)

interface FormErrorsProviderProps {
  value: FormErrorsContextValue
  children: React.ReactNode
}

export function FormErrorsProvider({ value, children }: FormErrorsProviderProps) {
  return <FormErrorsContext.Provider value={value}>{children}</FormErrorsContext.Provider>
}

// Returns null when used outside a <Form> — input components degrade gracefully.
export function useFormErrorsContext(): FormErrorsContextValue | null {
  return useContext(FormErrorsContext)
}
