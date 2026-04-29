import React from 'react'
import type { FormErrorsConfig } from '../../types'

interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode
  className?: string
  // FUTURE: errorsConfig?: FormErrorsConfig — passed to FormErrorsContext
  // FUTURE: formState / setFormState from useFormState — passed to FormErrorsContext
  // FUTURE: csrfToken?: string — consumed by useSecureSubmit
}

// Suppress unused import warning until FormErrorsConfig is wired to context
type _FormErrorsConfig = FormErrorsConfig

export function Form({ children, className, onSubmit, ...rest }: FormProps) {
  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    // FUTURE: useSecureSubmit runs all security + validation checks here
    // before delegating to the consumer's onSubmit handler
    onSubmit?.(e)
  }

  return (
    // FUTURE: <UserActionsContext.Provider> wraps here (outermost — tracks all interactions)
    // FUTURE: <FormProgressContext.Provider> wraps here
    // FUTURE: <FormErrorsContext.Provider> wraps here (innermost — closest to inputs)
    <form
      className={['sform', className].filter(Boolean).join(' ')}
      onSubmit={handleSubmit}
      noValidate
      {...rest}
    >
      {children}
    </form>
  )
}
