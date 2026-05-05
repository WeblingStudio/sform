import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'

const MAX_ENTRIES = 50

export interface FieldAuditEntry {
  fieldId: string
  hasCompletedInteraction: boolean
  allTrusted: boolean
  // Sticky: once false, preserved even if later reports show allTrusted: true
  everUntrusted: boolean
  isSuspiciousCurrent: boolean
  // Sticky: once true, preserved even if useEntryDuration resets on re-entry
  isSuspiciousEver: boolean
  // 0 for components that don't use useEntryDuration (select, checkbox, radio)
  changeCount: number
  minKeystrokeInterval: number | null
  lastReportedAt: number
}

export interface UserActionsContextValue {
  reportFieldActivity: (
    fieldId: string,
    interaction: { hasCompletedInteraction: boolean; allTrusted: boolean },
    duration?: { isSuspicious: boolean; changeCount: number; minKeystrokeInterval: number | null }
  ) => void
  reportHoneypotFill: (fieldName: string) => void
  // Called by <Honeypot> on mount so useSecureSubmit can check submit values directly,
  // catching bots that set DOM values without triggering onChange.
  registerHoneypotField: (fieldName: string) => void
  reportSpamClicks: (clickCount: number) => void
  hasHoneypotFill: boolean
  // Hard gate: sub-50ms keystrokes detected (isSuspiciousEver). Strong bot signal.
  hasSuspiciousActivity: boolean
  // Telemetry only: any event had isTrusted=false (everUntrusted). Legitimate sources
  // include browser autofill, password managers, and extensions — not a bot signal.
  hasUntrustedEvents: boolean
  spamClickCount: number
  getFieldEntry: (fieldId: string) => FieldAuditEntry | undefined
  getHoneypotFields: () => string[]
}

const UserActionsContext = createContext<UserActionsContextValue | null>(null)

interface UserActionsProviderProps {
  children: React.ReactNode
}

export function UserActionsProvider({ children }: UserActionsProviderProps) {
  const fieldEntriesRef = useRef<Record<string, FieldAuditEntry>>({})
  const honeypotFieldsRef = useRef<Set<string>>(new Set())
  // Ref shadows for each monotonic flag — avoid redundant setState calls in reportFieldActivity
  const hasSuspiciousActivityRef = useRef(false)
  const hasUntrustedEventsRef = useRef(false)

  const [hasHoneypotFill, setHasHoneypotFill] = useState(false)
  const [hasSuspiciousActivity, setHasSuspiciousActivity] = useState(false)
  const [hasUntrustedEvents, setHasUntrustedEvents] = useState(false)
  const [spamClickCount, setSpamClickCount] = useState(0)

  const reportFieldActivity = useCallback(
    (
      fieldId: string,
      interaction: { hasCompletedInteraction: boolean; allTrusted: boolean },
      duration?: { isSuspicious: boolean; changeCount: number; minKeystrokeInterval: number | null }
    ) => {
      const existing = fieldEntriesRef.current[fieldId]
      const everUntrusted = (existing?.everUntrusted ?? false) || !interaction.allTrusted
      const isSuspiciousEver = (existing?.isSuspiciousEver ?? false) || (duration?.isSuspicious ?? false)

      // Trim one non-suspicious entry before inserting a brand-new field ID.
      // Only isSuspiciousEver entries are preserved — everUntrusted is telemetry and can be evicted.
      if (!existing && Object.keys(fieldEntriesRef.current).length >= MAX_ENTRIES) {
        for (const key of Object.keys(fieldEntriesRef.current)) {
          const e = fieldEntriesRef.current[key]
          if (!e) continue
          if (!e.isSuspiciousEver) {
            const { [key]: _dropped, ...rest } = fieldEntriesRef.current
            fieldEntriesRef.current = rest
            break
          }
        }
      }

      fieldEntriesRef.current = {
        ...fieldEntriesRef.current,
        [fieldId]: {
          fieldId,
          hasCompletedInteraction: interaction.hasCompletedInteraction,
          allTrusted: interaction.allTrusted,
          everUntrusted,
          isSuspiciousCurrent: duration?.isSuspicious ?? false,
          isSuspiciousEver,
          changeCount: duration?.changeCount ?? 0,
          minKeystrokeInterval: duration?.minKeystrokeInterval ?? null,
          lastReportedAt: Date.now(),
        },
      }

      if (isSuspiciousEver && !hasSuspiciousActivityRef.current) {
        hasSuspiciousActivityRef.current = true
        setHasSuspiciousActivity(true)
      }
      if (everUntrusted && !hasUntrustedEventsRef.current) {
        hasUntrustedEventsRef.current = true
        setHasUntrustedEvents(true)
      }
    },
    []
  )

  const reportHoneypotFill = useCallback((_fieldName: string) => {
    setHasHoneypotFill(true)
  }, [])

  const registerHoneypotField = useCallback((fieldName: string) => {
    honeypotFieldsRef.current.add(fieldName)
  }, [])

  const getHoneypotFields = useCallback((): string[] => {
    return Array.from(honeypotFieldsRef.current)
  }, [])

  // Keep the highest count seen — a reset + retry shouldn't erase a prior spam burst.
  const reportSpamClicks = useCallback((clickCount: number) => {
    setSpamClickCount((prev) => Math.max(prev, clickCount))
  }, [])

  const getFieldEntry = useCallback(
    (fieldId: string): FieldAuditEntry | undefined => fieldEntriesRef.current[fieldId],
    []
  )

  const value = useMemo(
    () => ({
      reportFieldActivity,
      reportHoneypotFill,
      registerHoneypotField,
      reportSpamClicks,
      hasHoneypotFill,
      hasSuspiciousActivity,
      hasUntrustedEvents,
      spamClickCount,
      getFieldEntry,
      getHoneypotFields,
    }),
    [reportFieldActivity, reportHoneypotFill, registerHoneypotField, reportSpamClicks, hasHoneypotFill, hasSuspiciousActivity, hasUntrustedEvents, spamClickCount, getFieldEntry, getHoneypotFields]
  )

  return <UserActionsContext.Provider value={value}>{children}</UserActionsContext.Provider>
}

// Returns null when used outside a <Form> — consumers degrade gracefully.
export function useUserActionsContext(): UserActionsContextValue | null {
  return useContext(UserActionsContext)
}
