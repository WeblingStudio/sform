import React, { useMemo, useState } from 'react'
import { useFormValidation } from '../../hooks/useFormValidation'
import { useSecureSubmit } from '../../hooks/useSecureSubmit'
import { FormErrorsProvider } from '../../context/FormErrorsContext'
import { UserActionsProvider, useUserActionsContext } from '../../context/UserActionsContext'
import { FormProgressProvider } from '../../context/FormProgressContext'
import type { InlineMode } from '../../context/FormErrorsContext'
import type { FormStateResult } from '../../hooks/useFormState'
import type { FormErrorsConfig, FormValues, PageConfig } from '../../types'
import { joinClasses } from '../../utils/class'

export interface FormSubmitSecurity {
  csrfHeaders: Record<string, string>
  spamClickCount: number
}

const NOOP_SET_VALUE = (_fieldId: string, _value: unknown): void => {}
const EMPTY_FORM_VALUES: FormValues = {}

interface FormProps extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> {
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
  // Managed form state from useFormState. When provided, field values are tracked
  // in React state and used as the source of truth for validation on submit.
  formState?: FormStateResult
  csrfToken?: string
  pages?: PageConfig[]
  onSubmit?: (e: React.SubmitEvent<HTMLFormElement>, security: FormSubmitSecurity) => void
}

// Outer shell — provides UserActionsProvider and FormProgressProvider so FormCore hooks can read them.
export function Form(props: FormProps) {
  return (
    <UserActionsProvider>
      <FormProgressProvider pages={props.pages ?? []}>
        <FormCore {...props} />
      </FormProgressProvider>
    </UserActionsProvider>
  )
}

// Inner component — runs inside UserActionsProvider so useSecureSubmit can read the context.
function FormCore({
  children,
  className,
  onSubmit,
  errorsConfig = {},
  inlineMode = 'blur',
  formState,
  csrfToken,
  pages: _pages,
  ...rest
}: FormProps) {
  const validation = useFormValidation(errorsConfig)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const userActionsCtx = useUserActionsContext()
  const { isSubmissionSafe, csrfHeaders } = useSecureSubmit({ errorsConfig, csrfToken })

  const formValues = formState?.values ?? EMPTY_FORM_VALUES
  const setFormValue = formState?.setValue ?? NOOP_SET_VALUE

  const contextValue = useMemo(
    () => ({ ...validation, inlineMode, hasSubmitted, formValues, setFormValue }),
    [validation, inlineMode, hasSubmitted, formValues, setFormValue]
  )

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    // Use tracked state when available; fall back to FormData for uncontrolled forms.
    // Unchecked checkboxes are absent from FormData and validated as '' via validateAll's ?? '' fallback.
    const submitValues: FormValues = formState
      ? formState.values
      : Object.fromEntries(new FormData(e.currentTarget))
    const isClean = validation.validateAll(submitValues)
    setHasSubmitted(true)

    if (!isClean) return
    if (!isSubmissionSafe(submitValues)) return
    onSubmit?.(e, { csrfHeaders, spamClickCount: userActionsCtx?.spamClickCount ?? 0 })
  }

  return (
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
