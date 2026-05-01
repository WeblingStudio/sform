import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useFormState } from './useFormState'

describe('useFormState', () => {
  it('starts with provided initial values', () => {
    const { result } = renderHook(() => useFormState({ name: 'Alice' }))
    expect(result.current.values).toEqual({ name: 'Alice' })
  })

  it('isDirty is false on mount', () => {
    const { result } = renderHook(() => useFormState({ name: '' }))
    expect(result.current.isDirty).toBe(false)
  })

  it('isDirty becomes true after setValue', () => {
    const { result } = renderHook(() => useFormState({ name: '' }))
    act(() => result.current.setValue('name', 'Bob'))
    expect(result.current.isDirty).toBe(true)
  })

  it('isDirty is false after reset to initial values', () => {
    const { result } = renderHook(() => useFormState({ name: '' }))
    act(() => result.current.setValue('name', 'Bob'))
    act(() => result.current.reset())
    expect(result.current.isDirty).toBe(false)
  })

  it('reset without arg resets to initial values captured at mount', () => {
    const { result } = renderHook(() => useFormState({ name: 'Alice' }))
    act(() => result.current.setValue('name', 'Bob'))
    act(() => result.current.reset())
    expect(result.current.values.name).toBe('Alice')
  })

  it('reset with overrides uses the override values, not initial', () => {
    const { result } = renderHook(() => useFormState({ name: 'Alice' }))
    act(() => result.current.reset({ name: 'Carol' }))
    expect(result.current.values.name).toBe('Carol')
    // isDirty compares against original initialValues at mount, so overrides cause dirty
    expect(result.current.isDirty).toBe(true)
  })

  it('captured initial values do not change when parent re-renders with a new object', () => {
    let initial = { name: '' }
    const { result, rerender } = renderHook(() => useFormState(initial))
    act(() => result.current.setValue('name', 'Bob'))
    initial = { name: 'CHANGED' }
    rerender()
    act(() => result.current.reset())
    // Still resets to '' — the ref captured at mount
    expect(result.current.values.name).toBe('')
  })

  it('setValues merges values without clearing other keys', () => {
    const { result } = renderHook(() => useFormState({ name: 'Alice', age: '30' }))
    act(() => result.current.setValues({ name: 'Bob' }))
    expect(result.current.values.name).toBe('Bob')
    expect(result.current.values.age).toBe('30')
  })

  it('isDirty detects keys added by conditional fields not in initialValues', () => {
    const { result } = renderHook(() => useFormState({ name: '' }))
    act(() => result.current.setValue('conditionalField', 'value'))
    expect(result.current.isDirty).toBe(true)
  })

  it('setValue for an unknown key adds it to values', () => {
    const { result } = renderHook(() => useFormState())
    act(() => result.current.setValue('newKey', 'newValue'))
    expect(result.current.values.newKey).toBe('newValue')
  })

  it('isDirty is false when value is reset to match initial after being changed', () => {
    const { result } = renderHook(() => useFormState({ name: '' }))
    act(() => result.current.setValue('name', 'Bob'))
    act(() => result.current.setValue('name', ''))
    expect(result.current.isDirty).toBe(false)
  })

  it('starts with empty values when no initialValues provided', () => {
    const { result } = renderHook(() => useFormState())
    expect(result.current.values).toEqual({})
    expect(result.current.isDirty).toBe(false)
  })
})
