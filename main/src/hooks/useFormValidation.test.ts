import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFormValidation } from './useFormValidation'
import type { FormErrorsConfig } from '../types'

const makeConfig = (overrides: Partial<FormErrorsConfig> = {}): FormErrorsConfig => ({
  name: [
    { label: 'Name is required', validate: (v) => (v ? null : 'Required') },
  ],
  email: [
    { label: 'Email is required', validate: (v) => (v ? null : 'Required') },
    { label: 'Email must contain @', validate: (v) => (typeof v === 'string' && v.includes('@') ? null : 'Invalid email') },
  ],
  ...overrides,
})

describe('useFormValidation', () => {
  it('starts with no errors', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    expect(result.current.hasErrors).toBe(false)
    expect(result.current.errors).toEqual({})
  })

  it('validate returns null for a passing field', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      const error = result.current.validate('name', 'Alice')
      expect(error).toBeNull()
    })
  })

  it('validate returns error for a failing field', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      const error = result.current.validate('name', '')
      expect(error?.message).toBe('Required')
    })
    expect(result.current.hasErrors).toBe(true)
  })

  it('validate stops at the first failing rule (first-error-wins)', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      // email is empty — first rule fires; second rule never runs
      const error = result.current.validate('email', '')
      expect(error?.message).toBe('Required')
    })
  })

  it('validate runs the second rule when the first passes', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      const error = result.current.validate('email', 'notanemail')
      expect(error?.message).toBe('Invalid email')
    })
  })

  it('validate passes formValues to each rule for cross-field validation', () => {
    const crossRule = vi.fn().mockReturnValue(null)
    const config: FormErrorsConfig = {
      confirm: [{ label: 'Confirm', validate: crossRule }],
    }
    const { result } = renderHook(() => useFormValidation(config))
    act(() => {
      result.current.validate('confirm', 'secret', { password: 'secret' })
    })
    expect(crossRule).toHaveBeenCalledWith('secret', { password: 'secret' })
  })

  it('validateAll validates every configured field and returns false when any fail', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      result.current.registerDynamicField('name')
      result.current.registerDynamicField('email')
    })
    let clean: boolean
    act(() => {
      clean = result.current.validateAll({ name: '', email: '' })
    })
    expect(clean!).toBe(false)
    expect(result.current.hasErrors).toBe(true)
  })

  it('validateAll returns true when all fields pass', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      result.current.registerDynamicField('name')
      result.current.registerDynamicField('email')
    })
    let clean: boolean
    act(() => {
      clean = result.current.validateAll({ name: 'Alice', email: 'alice@test.com' })
    })
    expect(clean!).toBe(true)
    expect(result.current.hasErrors).toBe(false)
  })

  it('getInlineError returns the message string for a failing field', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => { result.current.validate('name', '') })
    expect(result.current.getInlineError('name')).toBe('Required')
  })

  it('getInlineError returns null for a passing field', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => { result.current.validate('name', 'Alice') })
    expect(result.current.getInlineError('name')).toBeNull()
  })

  it('getErrorEntries preserves config key order', () => {
    const config: FormErrorsConfig = {
      z: [{ label: 'Z label', validate: () => 'err' }],
      a: [{ label: 'A label', validate: () => 'err' }],
    }
    const { result } = renderHook(() => useFormValidation(config))
    act(() => {
      result.current.registerDynamicField('z')
      result.current.registerDynamicField('a')
      result.current.validateAll({})
    })
    const entries = result.current.getErrorEntries()
    expect(entries.map((e) => e.fieldId)).toEqual(['z', 'a'])
  })

  it('clearError removes a single field error', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => { result.current.validate('name', '') })
    act(() => { result.current.clearError('name') })
    expect(result.current.getInlineError('name')).toBeNull()
  })

  it('clearAll removes all errors', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => { result.current.validateAll({}) })
    act(() => { result.current.clearAll() })
    expect(result.current.hasErrors).toBe(false)
    expect(result.current.getErrorEntries()).toHaveLength(0)
  })

  it('validate is safe for an unconfigured field', () => {
    const { result } = renderHook(() => useFormValidation(makeConfig()))
    act(() => {
      const error = result.current.validate('unknownField', 'value')
      expect(error).toBeNull()
    })
  })

  describe('dynamic field registration', () => {
    it('registerDynamicField makes validate run against the new rules', () => {
      const { result } = renderHook(() => useFormValidation({}))
      act(() => {
        result.current.registerDynamicField('phone', [{ label: 'Phone', validate: (v) => (v ? null : 'Required') }])
      })
      act(() => {
        const error = result.current.validate('phone', '')
        expect(error?.message).toBe('Required')
      })
    })

    it('validateAll includes dynamically registered fields', () => {
      const { result } = renderHook(() => useFormValidation({}))
      act(() => {
        result.current.registerDynamicField('phone', [{ label: 'Phone', validate: (v) => (v ? null : 'Required') }])
      })
      let clean: boolean
      act(() => { clean = result.current.validateAll({ phone: '' }) })
      expect(clean!).toBe(false)
    })

    it('static errorsConfig takes precedence over a dynamic entry for the same field', () => {
      const staticConfig: FormErrorsConfig = {
        name: [{ label: 'Name', validate: (v) => (typeof v === 'string' && v.length >= 3 ? null : 'Min 3 chars') }],
      }
      const { result } = renderHook(() => useFormValidation(staticConfig))
      act(() => {
        // Dynamic registers a simple required rule — static min-length rule should win
        result.current.registerDynamicField('name', [{ label: 'Name', validate: (v) => (v ? null : 'Required') }])
      })
      act(() => {
        // 'Al' passes required (non-empty) but fails static min-length
        const error = result.current.validate('name', 'Al')
        expect(error?.message).toBe('Min 3 chars')
      })
    })

    it('deregisterDynamicField removes the field from validation', () => {
      const { result } = renderHook(() => useFormValidation({}))
      act(() => {
        result.current.registerDynamicField('phone', [{ label: 'Phone', validate: (v) => (v ? null : 'Required') }])
      })
      act(() => { result.current.deregisterDynamicField('phone') })
      act(() => {
        const error = result.current.validate('phone', '')
        expect(error).toBeNull()
      })
    })
  })
})
