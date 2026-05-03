import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useEncryptedOptions } from './useEncryptedOptions'
import type { OptionItem } from '../types'

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

const OPTIONS: OptionItem[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry' },
]

describe('useEncryptedOptions', () => {
  describe('token generation', () => {
    it('assigns a UUID token to every option', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      for (const opt of result.current.encryptedOptions) {
        expect(UUID_REGEX.test(opt.value)).toBe(true)
      }
    })

    it('token is never equal to the real option value', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      const realValues = OPTIONS.map((o) => o.value)
      for (const opt of result.current.encryptedOptions) {
        expect(realValues).not.toContain(opt.value)
      }
    })

    it('tokens are stable across re-renders (same options → same tokens)', () => {
      const { result, rerender } = renderHook(() => useEncryptedOptions(OPTIONS))
      const firstTokens = result.current.encryptedOptions.map((o) => o.value)
      rerender()
      const secondTokens = result.current.encryptedOptions.map((o) => o.value)
      expect(secondTokens).toEqual(firstTokens)
    })

    it('preserves label and disabled flag — only value is replaced', () => {
      const opts: OptionItem[] = [{ label: 'Apple', value: 'apple', disabled: true }]
      const { result } = renderHook(() => useEncryptedOptions(opts))
      expect(result.current.encryptedOptions[0]?.label).toBe('Apple')
      expect(result.current.encryptedOptions[0]?.disabled).toBe(true)
    })
  })

  describe('decryptTrusted', () => {
    it('returns the real value when isTrusted is true', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      const token = result.current.encryptedOptions[0]?.value ?? ''
      expect(result.current.decryptTrusted(token, true)).toBe('apple')
    })

    it('returns null when isTrusted is false — security invariant, never negotiable', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      const token = result.current.encryptedOptions[0]?.value ?? ''
      expect(result.current.decryptTrusted(token, false)).toBeNull()
    })

    it('returns null for an unknown token even when isTrusted is true', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      expect(result.current.decryptTrusted('not-a-real-token', true)).toBeNull()
    })
  })

  describe('encryptToToken', () => {
    it('maps a real value to its stable session token', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      const token = result.current.encryptToToken('apple')
      expect(token).not.toBeNull()
      expect(UUID_REGEX.test(token!)).toBe(true)
      // Token returned matches what encryptedOptions has
      expect(token).toBe(result.current.encryptedOptions[0]?.value)
    })

    it('returns null for a real value not present in current options', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      expect(result.current.encryptToToken('mango')).toBeNull()
    })
  })

  describe('UUID uniqueness (real crypto)', () => {
    it('each option in the list gets a distinct token', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      const tokens = result.current.encryptedOptions.map((o) => o.value)
      expect(new Set(tokens).size).toBe(tokens.length)
    })
  })

  describe('deterministic tokens via spy', () => {
    let callCount = 0

    beforeEach(() => {
      callCount = 0
      vi.spyOn(crypto, 'randomUUID').mockImplementation(() => {
        callCount += 1
        return `00000000-0000-0000-0000-${String(callCount).padStart(12, '0')}` as ReturnType<typeof crypto.randomUUID>
      })
    })

    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('assigns deterministic tokens when randomUUID is mocked', () => {
      const { result } = renderHook(() => useEncryptedOptions(OPTIONS))
      expect(result.current.encryptedOptions[0]?.value).toBe('00000000-0000-0000-0000-000000000001')
      expect(result.current.encryptedOptions[1]?.value).toBe('00000000-0000-0000-0000-000000000002')
    })

    it('does not call randomUUID again on re-render (tokens cached in ref)', () => {
      const { rerender } = renderHook(() => useEncryptedOptions(OPTIONS))
      const callsAfterMount = callCount
      rerender()
      expect(callCount).toBe(callsAfterMount) // no new UUID calls on re-render
    })
  })
})
