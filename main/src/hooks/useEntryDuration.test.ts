import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useEntryDuration } from './useEntryDuration'

function makeFocus() {
  return {} as React.FocusEvent<HTMLInputElement>
}

function makeChange() {
  return {} as React.ChangeEvent<HTMLInputElement>
}

function makeBlur() {
  return {} as React.FocusEvent<HTMLInputElement>
}

describe('useEntryDuration', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(0)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('starts with isSuspicious false', () => {
    const { result } = renderHook(() => useEntryDuration())
    expect(result.current.isSuspicious).toBe(false)
  })

  it('starts with changeCount 0 and minKeystrokeInterval null', () => {
    const { result } = renderHook(() => useEntryDuration())
    expect(result.current.changeCount).toBe(0)
    expect(result.current.minKeystrokeInterval).toBeNull()
  })

  it('isSuspicious is not set when there is only one change', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.isSuspicious).toBe(false)
  })

  it('isSuspicious is not set when intervals exceed the threshold', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(100)
      result.current.handlers.onChange(makeChange())
      vi.advanceTimersByTime(100)
      result.current.handlers.onChange(makeChange())
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.isSuspicious).toBe(false)
  })

  it('isSuspicious is set on blur when interval falls below 50ms', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
      vi.advanceTimersByTime(10) // 10ms < 50ms threshold
      result.current.handlers.onChange(makeChange())
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.isSuspicious).toBe(true)
  })

  it('isSuspicious is set on blur, not during onChange', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
    })
    // Not yet blurred — still false
    expect(result.current.isSuspicious).toBe(false)
  })

  it('changeCount and minKeystrokeInterval are exposed after blur', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(100)
      result.current.handlers.onChange(makeChange())
      vi.advanceTimersByTime(200)
      result.current.handlers.onChange(makeChange())
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.changeCount).toBe(2)
    expect(result.current.minKeystrokeInterval).toBe(200)
  })

  it('onFocus resets the session — isSuspicious clears on re-entry', () => {
    const { result } = renderHook(() => useEntryDuration())
    // Trigger suspicious in first session
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
      vi.advanceTimersByTime(10)
      result.current.handlers.onChange(makeChange())
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.isSuspicious).toBe(true)
    // Re-focus resets
    act(() => { result.current.handlers.onFocus(makeFocus()) })
    expect(result.current.isSuspicious).toBe(false)
    expect(result.current.changeCount).toBe(0)
    expect(result.current.minKeystrokeInterval).toBeNull()
  })

  it('minKeystrokeInterval tracks the shortest interval across multiple changes', () => {
    const { result } = renderHook(() => useEntryDuration())
    act(() => {
      result.current.handlers.onFocus(makeFocus())
      vi.advanceTimersByTime(100)
      result.current.handlers.onChange(makeChange()) // 100ms
      vi.advanceTimersByTime(200)
      result.current.handlers.onChange(makeChange()) // 200ms
      vi.advanceTimersByTime(30)
      result.current.handlers.onChange(makeChange()) // 30ms
      result.current.handlers.onBlur(makeBlur())
    })
    expect(result.current.minKeystrokeInterval).toBe(30)
  })
})
