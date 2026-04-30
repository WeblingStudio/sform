import { useMemo } from 'react'
import { useUserActionsContext } from '../context/UserActionsContext'
import type { FormErrorsConfig, FormValues } from '../types'

interface SecureSubmitOptions {
  errorsConfig: FormErrorsConfig
  csrfToken?: string
}

interface SecureSubmitResult {
  isSubmissionSafe: (submitValues: FormValues) => boolean
  csrfHeaders: Record<string, string>
}

export function useSecureSubmit({ errorsConfig, csrfToken }: SecureSubmitOptions): SecureSubmitResult {
  const userActionsCtx = useUserActionsContext()

  const csrfHeaders = useMemo(
    (): Record<string, string> => (csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    [csrfToken]
  )

  const isSubmissionSafe = (submitValues: FormValues): boolean => {
    if (!userActionsCtx) return true

    if (userActionsCtx.hasHoneypotFill) return false
    if (userActionsCtx.hasSuspiciousActivity) return false

    // A valued field with no recorded interaction was filled without user input
    for (const fieldId of Object.keys(errorsConfig)) {
      const value = submitValues[fieldId]
      const hasValue = value !== undefined && value !== '' && value !== null
      if (!hasValue) continue

      const entry = userActionsCtx.getFieldEntry(fieldId)
      if (!entry || !entry.hasCompletedInteraction) return false
    }

    return true
  }

  return { isSubmissionSafe, csrfHeaders }
}
