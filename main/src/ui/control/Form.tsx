import React from 'react'
import { useFormValidation } from '../../hooks/useFormValidation'
import type { FormErrorsConfig } from '../../types'

interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode
  className?: string
  // Validation rules per field id. Passed to useFormValidation to drive
  // inline errors (on blur) and the error list (on submit attempt).
  errorsConfig?: FormErrorsConfig
  // FUTURE: formState / setFormState from useFormState passed here
  // FUTURE: csrfToken?: string consumed by useSecureSubmit
}

export function Form({ children, className, onSubmit, errorsConfig = {}, ...rest }: FormProps) {
  // Prefixed _: intentionally unused until FormErrorsContext.Provider is implemented.
  const _validation = useFormValidation(errorsConfig)

  // FUTURE: _validation result passed to FormErrorsContext.Provider so all
  // form-tree components can read errors and trigger field-level validation.

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    // FUTURE: useSecureSubmit orchestrates here:
    //   1. validation.validateAll(formValues) — suppress if any errors
    //   2. honeypot check via UserActionsContext
    //   3. interaction + duration checks per field
    //   4. spam click check via usePreventSpamClicks
    //   5. attach CSRF token header
    //   6. call consumer's onSubmit only if all checks pass
    onSubmit?.(e)
  }

  return (
    // FUTURE: <UserActionsContext.Provider> wraps here (outermost — tracks all interactions)
    // FUTURE: <FormProgressContext.Provider> wraps here
    // FUTURE: <FormErrorsContext.Provider value={validation}> wraps here (innermost)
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
