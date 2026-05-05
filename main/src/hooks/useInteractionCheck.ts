import { useCallback, useMemo, useRef, useState } from 'react'
import type React from 'react'

// Generic over the element type so the same hook works for <input>, <select>,
// and <fieldset> (RadioInput uses fieldset-level focus/blur which bubble from
// child radios).
export interface InteractionCheckResult<T extends HTMLElement = HTMLInputElement> {
  handlers: {
    onFocus: React.FocusEventHandler<T>
    onChange: React.ChangeEventHandler<T>
    onBlur: React.FocusEventHandler<T>
  }
  // True on the first trusted onFocus — used to gate options out of the DOM until
  // a real user interaction, preventing programmatic scraping. Monotonic: never unset.
  hasReceivedFocus: boolean
  // Returns the synchronously-updated interaction state after any handler call.
  // Read this in handleBlur rather than storing hasCompletedInteraction/allTrusted as
  // separate reactive properties — the state setters called inside onBlur haven't
  // committed by the time the component reads back from the hook in the same handler.
  getInteractionState: () => { hasCompletedInteraction: boolean; allTrusted: boolean }
}

export function useInteractionCheck<T extends HTMLElement = HTMLInputElement>(): InteractionCheckResult<T> {
  // Refs track the current focus session; state persists across sessions.
  const hasTrustedFocus = useRef(false)
  const hasTrustedChange = useRef(false)
  // Ref guard prevents repeated setHasReceivedFocus calls on every focus, keeping
  // the onFocus useCallback dep array empty (closes only over refs and state setters).
  const hasReceivedFocusRef = useRef(false)
  const hasCompletedInteractionRef = useRef(false)
  // allTrustedRef mirrors session trust state. True initially; set false on any
  // untrusted onChange; recovers to true after a fully trusted focus→change→blur.
  const allTrustedRef = useRef(true)

  const [hasReceivedFocus, setHasReceivedFocus] = useState(false)

  // Handlers close only over refs (stable) and state setters (stable)
  // Empty dep arrays are correct
  const onFocus = useCallback<React.FocusEventHandler<T>>((e) => {
    hasTrustedFocus.current = e.nativeEvent.isTrusted
    hasTrustedChange.current = false
    if (e.nativeEvent.isTrusted && !hasReceivedFocusRef.current) {
      hasReceivedFocusRef.current = true
      setHasReceivedFocus(true)
    }
  }, [])

  const onChange = useCallback<React.ChangeEventHandler<T>>((e) => {
    const trustedEvent = e.nativeEvent.isTrusted
    hasTrustedChange.current = trustedEvent
    if (!trustedEvent) allTrustedRef.current = false
  }, [])

  const onBlur = useCallback<React.FocusEventHandler<T>>((e) => {
    const trustedEvent = e.nativeEvent.isTrusted
    const sessionFullyTrusted = hasTrustedFocus.current && hasTrustedChange.current && trustedEvent

    // Recover trust after a fully clean session; revoke on any untrusted event
    allTrustedRef.current = sessionFullyTrusted
    if (sessionFullyTrusted) hasCompletedInteractionRef.current = true
  }, [])

  const getInteractionState = useCallback(
    () => ({
      hasCompletedInteraction: hasCompletedInteractionRef.current,
      allTrusted: allTrustedRef.current,
    }),
    []
  )

  const handlers = useMemo(
    () => ({ onFocus, onChange, onBlur }),
    [onFocus, onChange, onBlur]
  )

  return { handlers, hasReceivedFocus, getInteractionState }
}
