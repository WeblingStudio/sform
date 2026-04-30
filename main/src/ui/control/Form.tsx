import React, { useMemo, useState } from 'react'
import { useFormValidation } from '../../hooks/useFormValidation'
import { FormErrorsProvider } from '../../context/FormErrorsContext'
import type { InlineMode } from '../../context/FormErrorsContext'
import type { FormErrorsConfig, FormValues } from '../../types'
import { joinClasses } from '../../utils/class'

interface FormProps extends React.FormHTMLAttributes<HTMLFormElement> {
  children: React.ReactNode
  className?: string
  // Validation rules per field id. Passed to useFormValidation to drive
  // inline errors and the error list.
  errorsConfig?: FormErrorsConfig
  // Controls when inline errors are shown:
  //   'blur'   immediately on field blur (default)
  //   'submit' only after the first submit attempt
  //   'page'   on page navigation in multi-page forms (FUTURE: FormProgressContext)
  inlineMode?: InlineMode
  // FUTURE: formState / setFormState from useFormState passed here
  // FUTURE: csrfToken?: string consumed by useSecureSubmit
}

export function Form({
  children,
  className,
  onSubmit,
  errorsConfig = {},
  inlineMode = 'blur',
  ...rest
}: FormProps) {
  const validation = useFormValidation(errorsConfig)
  const [hasSubmitted, setHasSubmitted] = useState(false)

  const contextValue = useMemo(
    () => ({ ...validation, inlineMode, hasSubmitted }),
    [validation, inlineMode, hasSubmitted]
  )

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    // FormData is a pragmatic placeholder until useFormState is implemented.
    // Unchecked checkboxes are absent from FormData and validated as '' via validateAll's ?? '' fallback.
    const formValues: FormValues = Object.fromEntries(new FormData(e.currentTarget))
    const isClean = validation.validateAll(formValues)
    setHasSubmitted(true)
    if (!isClean) return
    // FUTURE: useSecureSubmit orchestrates here:
    //   1. validateAll already run above
    //   2. honeypot check via UserActionsContext
    //   3. interaction + duration checks per field
    //   4. spam click check via usePreventSpamClicks
    //   5. attach CSRF token header
    onSubmit?.(e)
  }

  return (
    // FUTURE: <UserActionsContext.Provider> wraps here (outermost — tracks all interactions)
    // FUTURE: <FormProgressContext.Provider> wraps here
    <FormErrorsProvider value={contextValue}>
      <form
        className={joinClasses('sform', className)}
        onSubmit={handleSubmit}
        noValidate
        {...rest}
      >
        {children}
      </form>
    </FormErrorsProvider>
  )
}
