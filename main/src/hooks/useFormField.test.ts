import React from 'react'
import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFormField } from './useFormField'
import { FormErrorsProvider } from '../context/FormErrorsContext'
import type { FormErrorsContextValue } from '../context/FormErrorsContext'

function makeCtxValue(overrides: Partial<FormErrorsContextValue> = {}): FormErrorsContextValue {
  return {
    errors: {},
    hasErrors: false,
    validate: vi.fn().mockReturnValue(null),
    validateAll: vi.fn().mockReturnValue(true),
    clearError: vi.fn(),
    clearAll: vi.fn(),
    getInlineError: vi.fn().mockReturnValue(null),
    getErrorEntries: vi.fn().mockReturnValue([]),
    inlineMode: 'blur',
    hasSubmitted: false,
    formValues: {},
    setFormValue: vi.fn(),
    mergedConfig: {},
    registerDynamicField: vi.fn(),
    deregisterDynamicField: vi.fn(),
    ...overrides,
  }
}

function makeWrapper(ctx: FormErrorsContextValue) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(FormErrorsProvider, { value: ctx, children })
  }
}

describe('useFormField', () => {
  it('returns null fieldError when context has no error for the field', () => {
    const ctx = makeCtxValue({ getInlineError: vi.fn().mockReturnValue(null) })
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    expect(result.current.fieldError).toBeNull()
  })

  it('returns context error when present', () => {
    const ctx = makeCtxValue({ getInlineError: vi.fn().mockReturnValue('Required') })
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    expect(result.current.fieldError).toBe('Required')
  })

  it('context error takes precedence over propError', () => {
    const ctx = makeCtxValue({ getInlineError: vi.fn().mockReturnValue('Context error') })
    const { result } = renderHook(() => useFormField('name', 'Prop error'), { wrapper: makeWrapper(ctx) })
    expect(result.current.fieldError).toBe('Context error')
  })

  it('falls back to propError when outside a Form (null context)', () => {
    const { result } = renderHook(() => useFormField('name', 'Standalone error'))
    expect(result.current.fieldError).toBe('Standalone error')
  })

  it('returns null when outside a Form and no propError', () => {
    const { result } = renderHook(() => useFormField('name'))
    expect(result.current.fieldError).toBeNull()
  })

  it('triggerValidation calls ctx.validate in blur mode', () => {
    const ctx = makeCtxValue({ inlineMode: 'blur' })
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    act(() => { result.current.triggerValidation('Alice') })
    expect(ctx.validate).toHaveBeenCalledWith('name', 'Alice', ctx.formValues)
  })

  it('triggerValidation is a no-op in submit mode', () => {
    const ctx = makeCtxValue({ inlineMode: 'submit' })
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    act(() => { result.current.triggerValidation('Alice') })
    expect(ctx.validate).not.toHaveBeenCalled()
  })

  it('triggerValidation is a no-op in page mode', () => {
    const ctx = makeCtxValue({ inlineMode: 'page' })
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    act(() => { result.current.triggerValidation('Alice') })
    expect(ctx.validate).not.toHaveBeenCalled()
  })

  it('triggerValidation is a no-op outside a Form (null context)', () => {
    const { result } = renderHook(() => useFormField('name'))
    expect(() => {
      act(() => { result.current.triggerValidation('Alice') })
    }).not.toThrow()
  })

  it('setFormValue calls ctx.setFormValue with fieldId and value', () => {
    const ctx = makeCtxValue()
    const { result } = renderHook(() => useFormField('name'), { wrapper: makeWrapper(ctx) })
    act(() => { result.current.setFormValue('Bob') })
    expect(ctx.setFormValue).toHaveBeenCalledWith('name', 'Bob')
  })

  it('setFormValue is a safe no-op outside a Form (null context)', () => {
    const { result } = renderHook(() => useFormField('name'))
    expect(() => {
      act(() => { result.current.setFormValue('Bob') })
    }).not.toThrow()
  })

  it('context present but error-free does not fall back to propError', () => {
    // Context is authoritative once a <Form> is present — propError is only for standalone use.
    // A broken implementation like `ctx.getInlineError(id) ?? propError` would fail this.
    const ctx = makeCtxValue({ getInlineError: vi.fn().mockReturnValue(null) })
    const { result } = renderHook(() => useFormField('name', 'Prop error'), { wrapper: makeWrapper(ctx) })
    expect(result.current.fieldError).toBeNull()
  })
})
