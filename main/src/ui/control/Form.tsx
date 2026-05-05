import React, { useEffect, useMemo, useState } from 'react'
import { useFormValidation } from '../../hooks/useFormValidation'
import { useSecureSubmit } from '../../hooks/useSecureSubmit'
import { FormErrorsProvider } from '../../context/FormErrorsContext'
import { UserActionsProvider, useUserActionsContext } from '../../context/UserActionsContext'
import { FormProgressProvider } from '../../context/FormProgressContext'
import type { InlineMode } from '../../context/FormErrorsContext'
import { useFormState, type FormStateResult } from '../../hooks/useFormState'
import type { FormErrorsConfig, FormValues } from '../../types'
import { joinClasses } from '../../utils/class'
import { reportAutofillFields } from '../../utils/autofill'
import { Honeypot } from './Honeypot'

export interface FormSubmitSecurity {
  csrfHeaders: Record<string, string>
  spamClickCount: number
  // True if any field event had isTrusted=false (autofill, password managers, extensions).
  // Not a bot signal — provided for consumer telemetry only.
  hasUntrustedEvents: boolean
}

const NOOP_SET_VALUE = (_fieldId: string, _value: unknown): void => {}
const EMPTY_FORM_VALUES: FormValues = {}

interface FormProps<T extends FormValues> extends Omit<React.FormHTMLAttributes<HTMLFormElement>, 'onSubmit'> {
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
  formState?: FormStateResult<T>  
  csrfToken?: string
  onSubmit?: (e: React.SubmitEvent<HTMLFormElement>, security: FormSubmitSecurity) => void
}

// Outer shell — provides UserActionsProvider and FormProgressProvider so FormCore hooks can read them.
export function Form<T extends FormValues>(props: FormProps<T>) {
  return (
    <UserActionsProvider>
      <FormProgressProvider>
        <FormCore {...props} />
      </FormProgressProvider>
    </UserActionsProvider>
  )
}

// Inner component — runs inside UserActionsProvider so useSecureSubmit can read the context.
function FormCore<T extends FormValues>({
  children,
  className,
  onSubmit,
  errorsConfig = {},
  inlineMode = 'blur',
  formState,
  csrfToken,
  ...rest
}: FormProps<T>) {
  const validation = useFormValidation(errorsConfig)
  const [hasSubmitted, setHasSubmitted] = useState(false)
  const userActionsCtx = useUserActionsContext()
  const { isSubmissionSafe, csrfHeaders } = useSecureSubmit({
    errorsConfig: validation.mergedConfig,
    csrfToken,
    getBaselineValues: formState?.getBaselineValues,
  })

  // When reset() is called on formState, clear all validation errors and the
  // submission flag so the form returns to its pre-submission state.
  useEffect(() => {
    if (formState?.resetVersion) {
      validation.clearAll()
      setHasSubmitted(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formState?.resetVersion])

  const formValues = formState?.values ?? EMPTY_FORM_VALUES
  const setFormValue = formState?.setValue ?? NOOP_SET_VALUE

  const contextValue = useMemo(
    () => ({ ...validation, inlineMode, hasSubmitted, formValues, setFormValue }),
    [validation, inlineMode, hasSubmitted, formValues, setFormValue]
  )

  const handleSubmit = (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault()
    console.log('[Form] handleSubmit fired')
    // Belt-and-suspenders autofill reporting: catches fields where the CSS animation
    // didn't fire (stylesheet not imported, Firefox :autofill vs :-webkit-autofill, or
    // autofill applied before event listeners attached). Runs before isSubmissionSafe
    // so autofilled fields are already marked as completed in the audit log.
    reportAutofillFields(e.currentTarget, userActionsCtx)
    // Use tracked state when available; fall back to FormData for uncontrolled forms.
    // Unchecked checkboxes are absent from FormData and validated as '' via validateAll's ?? '' fallback.
    const submitValues: FormValues = formState
      ? formState.values
      : Object.fromEntries(new FormData(e.currentTarget))
    console.log('[Form] submitValues:', submitValues)
    const isClean = validation.validateAll(submitValues)
    console.log('[Form] isClean:', isClean)
    setHasSubmitted(true)

    if (!isClean) return
    const isSafe = isSubmissionSafe(submitValues)
    console.log('[Form] isSafe:', isSafe)
    if (!isSafe) return
    onSubmit?.(e, {
      csrfHeaders,
      spamClickCount: userActionsCtx?.spamClickCount ?? 0,
      hasUntrustedEvents: userActionsCtx?.hasUntrustedEvents ?? false,
    })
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

// function fn() {
//   const formState = useFormState({
//     name: '',
//     email: '',
//     bio: '',
//   })
// return <Form onSubmit={(e, security) => {
//     console.log('Form submitted with security info:', security)
//   }}
//   formState={formState}>
//   <Honeypot />
// </Form>

// }