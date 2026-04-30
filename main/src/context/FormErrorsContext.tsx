import React, { createContext, useContext } from 'react'
import type { FormValidationResult } from '../hooks/useFormValidation'

export type InlineMode = 'blur' | 'submit' | 'page'

export interface FormErrorsContextValue extends FormValidationResult {
  inlineMode: InlineMode
  hasSubmitted: boolean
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
