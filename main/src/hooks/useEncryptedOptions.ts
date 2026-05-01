import { useCallback, useMemo, useRef } from 'react'
import type { OptionItem } from '../types'

export interface EncryptedOptionsResult {
  // Same shape as the source options but with each `.value` replaced by a
  // session-unique opaque UUID token. Safe to spread into the DOM.
  encryptedOptions: OptionItem[]
  // Returns the real value only when isTrusted is true; null otherwise.
  // Mirrors the trust model of useInteractionCheck — genuine user-initiated
  // browser events set isTrusted; programmatic dispatches do not.
  decryptTrusted: (token: string, isTrusted: boolean) => string | null
  // Maps a real option value to its stable session token. Used by controlled
  // inputs that hold real values so checked/selected comparisons still work
  // without consumers ever touching tokens directly.
  encryptToToken: (realValue: string) => string | null
}

export function useEncryptedOptions(options: OptionItem[]): EncryptedOptionsResult {
  // Bidirectional maps live in refs so they persist across re-renders without
  // causing re-renders themselves, and are GC'd on unmount.
  const tokenToValue = useRef(new Map<string, string>())
  const valueToToken = useRef(new Map<string, string>())

  // Tokens are generated once per unique real value and reused on every
  // subsequent render — same options produce the same tokens for the component's
  // lifetime, so controlled comparisons remain stable.
  const encryptedOptions = useMemo<OptionItem[]>(
    () =>
      options.map((opt) => {
        let token = valueToToken.current.get(opt.value)
        if (!token) {
          token = crypto.randomUUID()
          valueToToken.current.set(opt.value, token)
          tokenToValue.current.set(token, opt.value)
        }
        return { ...opt, value: token }
      }),
    [options]
  )

  // Both callbacks close only over refs (stable) — empty dep arrays are correct.
  const decryptTrusted = useCallback((token: string, isTrusted: boolean): string | null => {
    if (!isTrusted) return null
    return tokenToValue.current.get(token) ?? null
  }, [])

  const encryptToToken = useCallback((realValue: string): string | null => {
    return valueToToken.current.get(realValue) ?? null
  }, [])

  return { encryptedOptions, decryptTrusted, encryptToToken }
}
