import { useMemo } from 'react'
import { useUserActionsContext } from '../context/UserActionsContext'
import type { FormErrorsConfig, FormValues } from '../types'

interface SecureSubmitOptions {
  errorsConfig: FormErrorsConfig
  csrfToken?: string
  // When provided, fields whose submitted value matches the committed baseline are
  // excluded from the interaction check — they were pre-loaded, not bot-filled.
  getBaselineValues?: () => FormValues
}

interface SecureSubmitResult {
  isSubmissionSafe: (submitValues: FormValues) => boolean
  csrfHeaders: Record<string, string>
}

export function useSecureSubmit({ errorsConfig, csrfToken, getBaselineValues }: SecureSubmitOptions): SecureSubmitResult {
  const userActionsCtx = useUserActionsContext()

  const csrfHeaders = useMemo(
    (): Record<string, string> => (csrfToken ? { 'X-CSRF-Token': csrfToken } : {}),
    [csrfToken]
  )

  const isSubmissionSafe = (submitValues: FormValues): boolean => {
    if (!userActionsCtx) return true

    if (userActionsCtx.hasHoneypotFill) {
      console.log('[useSecureSubmit] blocked: honeypot onChange triggered')
      return false
    }

    // Belt-and-suspenders: also check actual submit values for honeypot fields.
    // Catches bots that set input.value directly without triggering onChange.
    for (const fieldName of userActionsCtx.getHoneypotFields()) {
      const value = submitValues[fieldName]
      if (value !== undefined && value !== '' && value !== null) {
        console.log(`[useSecureSubmit] blocked: honeypot field "${fieldName}" has a value`)
        return false
      }
    }
    if (userActionsCtx.hasSuspiciousActivity) {
      console.log('[useSecureSubmit] blocked: machine-speed keystrokes detected')
      return false
    }

    // A valued field with no recorded interaction was filled without user input
    const committedValues = getBaselineValues?.() ?? {}
    for (const fieldId of Object.keys(errorsConfig)) {
      const value = submitValues[fieldId]
      const hasValue = value !== undefined && value !== '' && value !== null
      if (!hasValue) continue

      // Pre-loaded value the user never touched — not a bot signal
      if (value === committedValues[fieldId]) continue

      const entry = userActionsCtx.getFieldEntry(fieldId)
      if (!entry || !entry.hasCompletedInteraction) {
        console.log(`[useSecureSubmit] blocked: field "${fieldId}" has value but no completed interaction`, entry)
        return false
      }
    }

    return true
  }

  return { isSubmissionSafe, csrfHeaders }
}
