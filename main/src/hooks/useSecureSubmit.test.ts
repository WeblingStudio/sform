import React from 'react'
import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useSecureSubmit } from './useSecureSubmit'
import { UserActionsProvider, useUserActionsContext } from '../context/UserActionsContext'
import type { FormErrorsConfig, FormValues } from '../types'

const SIMPLE_CONFIG: FormErrorsConfig = {
  name: [{ label: 'Name', validate: (v) => (v ? null : 'Required') }],
  email: [{ label: 'Email', validate: (v) => (v ? null : 'Required') }],
}

function makeWrapper() {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(UserActionsProvider, null, children)
  }
}

// Combined hook so both useUserActionsContext and useSecureSubmit share the same provider instance.
function useCombo(config: FormErrorsConfig) {
  return {
    ctx: useUserActionsContext(),
    secure: useSecureSubmit({ errorsConfig: config }),
  }
}

describe('useSecureSubmit', () => {
  describe('outside a Form (null context)', () => {
    it('isSubmissionSafe returns true when UserActionsContext is absent', () => {
      const { result } = renderHook(() => useSecureSubmit({ errorsConfig: SIMPLE_CONFIG }))
      expect(result.current.isSubmissionSafe({})).toBe(true)
    })
  })

  describe('csrfHeaders', () => {
    it('returns empty object when no csrfToken provided', () => {
      const { result } = renderHook(() => useSecureSubmit({ errorsConfig: SIMPLE_CONFIG }), {
        wrapper: makeWrapper(),
      })
      expect(result.current.csrfHeaders).toEqual({})
    })

    it('returns X-CSRF-Token header when csrfToken is provided', () => {
      const { result } = renderHook(
        () => useSecureSubmit({ errorsConfig: SIMPLE_CONFIG, csrfToken: 'tok-abc' }),
        { wrapper: makeWrapper() }
      )
      expect(result.current.csrfHeaders).toEqual({ 'X-CSRF-Token': 'tok-abc' })
    })
  })

  describe('honeypot fill', () => {
    it('returns false after a honeypot field is filled via onChange', () => {
      const { result } = renderHook(() => useCombo({}), { wrapper: makeWrapper() })
      act(() => { result.current.ctx!.reportHoneypotFill('website') })
      expect(result.current.secure.isSubmissionSafe({})).toBe(false)
    })

    it('returns false when a registered honeypot field has a value in submitValues', () => {
      const { result } = renderHook(() => useCombo({}), { wrapper: makeWrapper() })
      act(() => { result.current.ctx!.registerHoneypotField('website') })
      expect(result.current.secure.isSubmissionSafe({ website: 'somevalue' })).toBe(false)
    })

    it('returns true when a registered honeypot field is empty in submitValues', () => {
      const { result } = renderHook(() => useCombo({}), { wrapper: makeWrapper() })
      act(() => { result.current.ctx!.registerHoneypotField('website') })
      expect(result.current.secure.isSubmissionSafe({ website: '' })).toBe(true)
    })
  })

  describe('suspicious activity', () => {
    it('returns false when machine-speed keystrokes are detected', () => {
      const { result } = renderHook(() => useCombo({}), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity(
          'email',
          { hasCompletedInteraction: true, allTrusted: true },
          { isSuspicious: true, changeCount: 10, minKeystrokeInterval: 20 }
        )
      })
      expect(result.current.secure.isSubmissionSafe({})).toBe(false)
    })

    it('returns true when only untrusted events are present (autofill / password manager)', () => {
      const { result } = renderHook(() => useCombo({}), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity(
          'email',
          { hasCompletedInteraction: true, allTrusted: false }, // everUntrusted — telemetry only
          { isSuspicious: false, changeCount: 1, minKeystrokeInterval: null }
        )
      })
      expect(result.current.secure.isSubmissionSafe({})).toBe(true)
    })
  })

  describe('interaction check', () => {
    it('returns false when a valued field has no audit entry', () => {
      const { result } = renderHook(
        () => useSecureSubmit({ errorsConfig: SIMPLE_CONFIG }),
        { wrapper: makeWrapper() }
      )
      // name has a value but no FieldAuditEntry
      expect(result.current.isSubmissionSafe({ name: 'Alice', email: 'a@b.com' })).toBe(false)
    })

    it('returns false when a valued field has an entry but hasCompletedInteraction is false', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: false, allTrusted: true })
        result.current.ctx!.reportFieldActivity('email', { hasCompletedInteraction: false, allTrusted: true })
      })
      expect(result.current.secure.isSubmissionSafe({ name: 'Alice', email: 'a@b.com' })).toBe(false)
    })

    it('returns true when all valued fields have completed interactions', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: true, allTrusted: true })
        result.current.ctx!.reportFieldActivity('email', { hasCompletedInteraction: true, allTrusted: true })
      })
      expect(result.current.secure.isSubmissionSafe({ name: 'Alice', email: 'a@b.com' })).toBe(true)
    })

    it('skips interaction check for fields with empty string values', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: true, allTrusted: true })
        // email has no entry but value is empty
      })
      const submitValues: FormValues = { name: 'Alice', email: '' }
      expect(result.current.secure.isSubmissionSafe(submitValues)).toBe(true)
    })

    it('skips interaction check for fields with undefined values', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: true, allTrusted: true })
      })
      const submitValues: FormValues = { name: 'Alice' } // email is undefined
      expect(result.current.secure.isSubmissionSafe(submitValues)).toBe(true)
    })

    it('skips interaction check for fields with null values', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: true, allTrusted: true })
      })
      const submitValues: FormValues = { name: 'Alice', email: null }
      expect(result.current.secure.isSubmissionSafe(submitValues)).toBe(true)
    })
  })

  describe('pre-loaded fields (getBaselineValues)', () => {
    it('returns true when a valued field matches the committed baseline and has no audit entry', () => {
      const { result } = renderHook(
        () => useSecureSubmit({
          errorsConfig: SIMPLE_CONFIG,
          getBaselineValues: () => ({ name: 'Alice', email: 'a@b.com' }),
        }),
        { wrapper: makeWrapper() }
      )
      expect(result.current.isSubmissionSafe({ name: 'Alice', email: 'a@b.com' })).toBe(true)
    })

    it('returns false when a valued field differs from the baseline and has no audit entry', () => {
      const { result } = renderHook(
        () => useSecureSubmit({
          errorsConfig: SIMPLE_CONFIG,
          getBaselineValues: () => ({ name: 'Alice', email: 'a@b.com' }),
        }),
        { wrapper: makeWrapper() }
      )
      // email was changed from the baseline — requires an audit entry
      expect(result.current.isSubmissionSafe({ name: 'Alice', email: 'new@b.com' })).toBe(false)
    })

    it('returns true when a field differs from baseline and has a completed audit entry', () => {
      const { result } = renderHook(
        () => ({
          ctx: useUserActionsContext(),
          secure: useSecureSubmit({
            errorsConfig: SIMPLE_CONFIG,
            getBaselineValues: () => ({ name: 'Alice', email: 'a@b.com' }),
          }),
        }),
        { wrapper: makeWrapper() }
      )
      act(() => {
        result.current.ctx!.reportFieldActivity('email', { hasCompletedInteraction: true, allTrusted: true })
      })
      expect(result.current.secure.isSubmissionSafe({ name: 'Alice', email: 'new@b.com' })).toBe(true)
    })

    it('returns true for all fields when no getBaselineValues is provided and all have audit entries', () => {
      const { result } = renderHook(() => useCombo(SIMPLE_CONFIG), { wrapper: makeWrapper() })
      act(() => {
        result.current.ctx!.reportFieldActivity('name', { hasCompletedInteraction: true, allTrusted: true })
        result.current.ctx!.reportFieldActivity('email', { hasCompletedInteraction: true, allTrusted: true })
      })
      expect(result.current.secure.isSubmissionSafe({ name: 'Alice', email: 'a@b.com' })).toBe(true)
    })
  })
})
