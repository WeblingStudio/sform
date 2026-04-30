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
  reportSpamClicks: (clickCount: number) => void
  hasHoneypotFill: boolean
  hasSuspiciousActivity: boolean
  spamClickCount: number
  getFieldEntry: (fieldId: string) => FieldAuditEntry | undefined
}

const UserActionsContext = createContext<UserActionsContextValue | null>(null)

interface UserActionsProviderProps {
  children: React.ReactNode
}

export function UserActionsProvider({ children }: UserActionsProviderProps) {
  const fieldEntriesRef = useRef<Record<string, FieldAuditEntry>>({})
  // Shadows hasSuspiciousActivity state to avoid redundant setState calls in reportFieldActivity
  const hasSuspiciousActivityRef = useRef(false)

  const [hasHoneypotFill, setHasHoneypotFill] = useState(false)
  const [hasSuspiciousActivity, setHasSuspiciousActivity] = useState(false)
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

      // Trim one non-suspicious entry before inserting a brand-new field ID
      if (!existing && Object.keys(fieldEntriesRef.current).length >= MAX_ENTRIES) {
        for (const key of Object.keys(fieldEntriesRef.current)) {
          const e = fieldEntriesRef.current[key]
          if (!e) continue
          if (!e.isSuspiciousEver && !e.everUntrusted) {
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

      if ((everUntrusted || isSuspiciousEver) && !hasSuspiciousActivityRef.current) {
        hasSuspiciousActivityRef.current = true
        setHasSuspiciousActivity(true)
      }
    },
    []
  )

  const reportHoneypotFill = useCallback((_fieldName: string) => {
    setHasHoneypotFill(true)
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
      reportSpamClicks,
      hasHoneypotFill,
      hasSuspiciousActivity,
      spamClickCount,
      getFieldEntry,
    }),
    [reportFieldActivity, reportHoneypotFill, reportSpamClicks, hasHoneypotFill, hasSuspiciousActivity, spamClickCount, getFieldEntry]
  )

  return <UserActionsContext.Provider value={value}>{children}</UserActionsContext.Provider>
}

// Returns null when used outside a <Form> — consumers degrade gracefully.
export function useUserActionsContext(): UserActionsContextValue | null {
  return useContext(UserActionsContext)
}
