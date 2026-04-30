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
  // True once the field has received a genuine focus → change → blur sequence.
  // Only set, never unset. A field confirmed as human-touched stays confirmed.
  // FUTURE: reported to UserActionsContext; read by useSecureSubmit to gate submission.
  hasCompletedInteraction: boolean
  // False if any event in the most recent complete session (focus → change → blur) was
  // not isTrusted. Recovers to true after a fully trusted session, so a user who
  // previously interacted via devtools can regain trust by completing a clean UI interaction.
  // FUTURE: reported to UserActionsContext; read by useSecureSubmit to gate submission.
  allTrusted: boolean
}

export function useInteractionCheck<T extends HTMLElement = HTMLInputElement>(): InteractionCheckResult<T> {
  // Refs track the current focus session; state persists across sessions.
  const hasTrustedFocus = useRef(false)
  const hasTrustedChange = useRef(false)

  const [hasCompletedInteraction, setHasCompletedInteraction] = useState(false)
  const [allTrusted, setAllTrusted] = useState(true)

  // Handlers close only over refs (stable) and state setters (stable) — empty dep arrays are correct.
  const onFocus = useCallback<React.FocusEventHandler<T>>((e) => {
    hasTrustedFocus.current = e.nativeEvent.isTrusted
    hasTrustedChange.current = false
  }, [])

  const onChange = useCallback<React.ChangeEventHandler<T>>((e) => {
    const trustedEvent = e.nativeEvent.isTrusted
    hasTrustedChange.current = trustedEvent
    if (!trustedEvent) setAllTrusted(false)
  }, [])

  const onBlur = useCallback<React.FocusEventHandler<T>>((e) => {
    const trustedEvent = e.nativeEvent.isTrusted
    const sessionFullyTrusted = hasTrustedFocus.current && hasTrustedChange.current && trustedEvent

    // Recover trust after a fully clean session; revoke on any untrusted event
    setAllTrusted(sessionFullyTrusted)
    if (sessionFullyTrusted) setHasCompletedInteraction(true)
  }, [])

  const handlers = useMemo(
    () => ({ onFocus, onChange, onBlur }),
    [onFocus, onChange, onBlur]
  )

  return { handlers, hasCompletedInteraction, allTrusted }
}
