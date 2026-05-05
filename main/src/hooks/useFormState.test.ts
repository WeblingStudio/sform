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
    const { result } = renderHook(() => useFormState<{ name: string; age?: string }>({ name: 'Alice', age: '30' }))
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

  describe('commit', () => {
    it('is exposed on the return value', () => {
      const { result } = renderHook(() => useFormState())
      expect(typeof result.current.commit).toBe('function')
    })

    it('populates form values with the committed baseline', () => {
      const { result } = renderHook(() => useFormState<{ name: string; email?: string }>())
      act(() => result.current.commit({ name: 'Alice', email: 'alice@example.com' }))
      expect(result.current.values).toEqual({ name: 'Alice', email: 'alice@example.com' })
    })

    it('isDirty is false immediately after commit, even when baseline differs from mount values', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: '' }))
      act(() => result.current.commit({ name: 'Alice' }))
      expect(result.current.isDirty).toBe(false)
    })

    it('isDirty becomes true after editing a field relative to committed baseline', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: '' }))
      act(() => result.current.commit({ name: 'Alice' }))
      act(() => result.current.setValue('name', 'Bob'))
      expect(result.current.isDirty).toBe(true)
    })

    it('isDirty is false when a field is edited back to the committed value', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: '' }))
      act(() => result.current.commit({ name: 'Alice' }))
      act(() => result.current.setValue('name', 'Bob'))
      act(() => result.current.setValue('name', 'Alice'))
      expect(result.current.isDirty).toBe(false)
    })

    it('reset() after commit returns to committed values, not original mount values', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: 'Mount' }))
      act(() => result.current.commit({ name: 'Committed' }))
      act(() => result.current.setValue('name', 'Edited') )
      act(() => result.current.reset())
      expect(result.current.values.name).toBe('Committed')
    })

    it('reset() after commit leaves isDirty false', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: 'Mount' }))
      act(() => result.current.commit({ name: 'Committed' }))
      act(() => result.current.setValue('name', 'Edited'))
      act(() => result.current.reset())
      expect(result.current.isDirty).toBe(false)
    })

    it('isDirty is false after commit even when newBaseline is the same reference as current values', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: '' }))
      act(() => result.current.setValue('name', 'Alice'))
      expect(result.current.isDirty).toBe(true)
      // commit with the same object reference React currently holds — triggers the bail-out path
      act(() => result.current.commit(result.current.values as { name: string }))
      expect(result.current.isDirty).toBe(false)
    })

    it('reset(toValues) after commit sets dirty relative to committed baseline, not toValues', () => {
      const { result } = renderHook(() => useFormState<{ name: string }>({ name: '' }))
      act(() => result.current.commit({ name: 'Committed' }))
      act(() => result.current.reset({ name: 'Override' }))
      // values are Override, but baseline is still Committed → dirty
      expect(result.current.values.name).toBe('Override')
      expect(result.current.isDirty).toBe(true)
    })

    it('completely replaces form state — keys not in newBaseline are removed', () => {
      const { result } = renderHook(() => useFormState<{ name: string, age?: string }>({ name: 'Alice', age: '30' }))
      act(() => result.current.commit({ name: 'Bob' }))
      expect(result.current.values.name).toBe('Bob')
      expect('age' in result.current.values).toBe(false)
    })

    it('second commit supersedes the first as the new baseline', () => {
      const { result } = renderHook(() => useFormState())
      act(() => result.current.commit({ name: 'First' }))
      act(() => result.current.commit({ name: 'Second' }))
      act(() => result.current.setValue('name', 'Edited'))
      act(() => result.current.reset())
      expect(result.current.values.name).toBe('Second')
    })

    it('second commit makes isDirty false even if values differ from the first commit', () => {
      const { result } = renderHook(() => useFormState())
      act(() => result.current.commit({ name: 'First' }))
      act(() => result.current.commit({ name: 'Second' }))
      expect(result.current.isDirty).toBe(false)
    })

    it('commit with empty object clears all form values and establishes empty baseline', () => {
      const { result } = renderHook(() => useFormState<{ name?: string; email?: string }>({ name: 'Alice', email: 'alice@example.com' }))
      act(() => result.current.commit({}))
      expect(result.current.values).toEqual({})
      expect(result.current.isDirty).toBe(false)
    })

    it('adding a new key after commit makes isDirty true', () => {
      const { result } = renderHook(() => useFormState())
      act(() => result.current.commit({ name: 'Alice' }))
      act(() => result.current.setValue('newField', 'value'))
      expect(result.current.isDirty).toBe(true)
    })
  })

  describe('resetVersion', () => {
    it('starts at 0', () => {
      const { result } = renderHook(() => useFormState({ name: '' }))
      expect(result.current.resetVersion).toBe(0)
    })

    it('increments by 1 on each reset() call', () => {
      const { result } = renderHook(() => useFormState({ name: '' }))
      act(() => result.current.reset())
      expect(result.current.resetVersion).toBe(1)
      act(() => result.current.reset())
      expect(result.current.resetVersion).toBe(2)
    })

    it('does not change on setValue', () => {
      const { result } = renderHook(() => useFormState({ name: '' }))
      act(() => result.current.setValue('name', 'Alice'))
      expect(result.current.resetVersion).toBe(0)
    })

    it('does not change on commit', () => {
      const { result } = renderHook(() => useFormState({ name: '' }))
      act(() => result.current.commit({ name: 'Alice' }))
      expect(result.current.resetVersion).toBe(0)
    })
  })

  describe('getBaselineValues', () => {
    it('returns empty object when no initialValues provided', () => {
      const { result } = renderHook(() => useFormState())
      expect(result.current.getBaselineValues()).toEqual({})
    })

    it('returns the initial values provided at mount', () => {
      const { result } = renderHook(() => useFormState({ name: 'Alice' }))
      expect(result.current.getBaselineValues()).toEqual({ name: 'Alice' })
    })

    it('returns the committed baseline after commit, not the mount values', () => {
      const { result } = renderHook(() => useFormState<{ name: string; email?: string }>({ name: 'Alice' }))
      act(() => result.current.commit({ name: 'Bob', email: 'bob@example.com' }))
      expect(result.current.getBaselineValues()).toEqual({ name: 'Bob', email: 'bob@example.com' })
    })

    it('is not affected by setValue — editing does not change the baseline', () => {
      const { result } = renderHook(() => useFormState<{ name: string; email?: string }>({ name: 'Alice' }))
      act(() => result.current.setValue('name', 'Edited'))
      expect(result.current.getBaselineValues()).toEqual({ name: 'Alice' })
    })
  })
})
