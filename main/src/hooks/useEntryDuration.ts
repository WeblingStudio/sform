import { useCallback, useMemo, useRef, useState } from 'react'
import type React from 'react'

// Below this interval between consecutive changes, input is considered machine-speed.
const MIN_HUMAN_INTERVAL_MS = 50

export interface EntryDurationResult {
  handlers: {
    onFocus: React.FocusEventHandler<HTMLInputElement>
    onChange: React.ChangeEventHandler<HTMLInputElement>
    onBlur: React.FocusEventHandler<HTMLInputElement>
  }
  // True if any keystroke interval fell below the human-plausible threshold.
  // Set on blur; persists until the next focus resets state.
  // FUTURE: reported to UserActionsContext audit log on each blur.
  isSuspicious: boolean
  // Exposed for UserActionsContext: raw counts for audit log entry.
  changeCount: number
  minKeystrokeInterval: number | null
}

export function useEntryDuration(): EntryDurationResult {
  const lastChangeAt = useRef<number | null>(null)
  const changeCountRef = useRef(0)
  const minIntervalRef = useRef<number | null>(null)

  const [isSuspicious, setIsSuspicious] = useState(false)
  const [changeCount, setChangeCount] = useState(0)
  const [minKeystrokeInterval, setMinKeystrokeInterval] = useState<number | null>(null)

  // Handlers close only over refs (stable) and state setters (stable) — empty dep arrays are correct.
  const onFocus = useCallback<React.FocusEventHandler<HTMLInputElement>>(() => {
    lastChangeAt.current = null
    changeCountRef.current = 0
    minIntervalRef.current = null
    setIsSuspicious(false)
    setChangeCount(0)
    setMinKeystrokeInterval(null)
  }, [])

  const onChange = useCallback<React.ChangeEventHandler<HTMLInputElement>>(() => {
    const now = Date.now()
    changeCountRef.current += 1

    if (lastChangeAt.current !== null) {
      const interval = now - lastChangeAt.current
      if (minIntervalRef.current === null || interval < minIntervalRef.current) {
        minIntervalRef.current = interval
      }
    }

    lastChangeAt.current = now
  }, [])

  const onBlur = useCallback<React.FocusEventHandler<HTMLInputElement>>(() => {
    const count = changeCountRef.current
    const min = minIntervalRef.current

    setChangeCount(count)
    setMinKeystrokeInterval(min)

    // Needs more than one change to compute an interval
    if (count > 1 && min !== null && min < MIN_HUMAN_INTERVAL_MS) {
      setIsSuspicious(true)
    }
  }, [])

  const handlers = useMemo(
    () => ({ onFocus, onChange, onBlur }),
    [onFocus, onChange, onBlur]
  )

  return { handlers, isSuspicious, changeCount, minKeystrokeInterval }
}
