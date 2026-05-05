import { describe, it, expect, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { usePreventSpamClicks } from './usePreventSpamClicks'

function makeMouseEvent() {
  return {} as React.MouseEvent<HTMLButtonElement>
}

describe('usePreventSpamClicks', () => {
  it('starts unlocked with clickCount 0', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    expect(result.current.isLocked).toBe(false)
    expect(result.current.clickCount).toBe(0)
  })

  it('first click fires the handler and locks when lock=true', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    act(() => { result.current.onClickWrapper(handler, true)(makeMouseEvent()) })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(result.current.isLocked).toBe(true)
    expect(result.current.clickCount).toBe(1)
  })

  it('first click fires the handler but does not lock by default', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    act(() => { result.current.onClickWrapper(handler)(makeMouseEvent()) })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(result.current.isLocked).toBe(false)
    expect(result.current.clickCount).toBe(1)
  })

  it('second click increments count but does not fire handler', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    const wrapped = result.current.onClickWrapper(handler)
    act(() => { wrapped(makeMouseEvent()) })
    act(() => { wrapped(makeMouseEvent()) })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(result.current.clickCount).toBe(2)
  })

  it('multiple spam clicks count correctly', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    const wrapped = result.current.onClickWrapper(handler)
    act(() => { wrapped(makeMouseEvent()) })
    act(() => { wrapped(makeMouseEvent()) })
    act(() => { wrapped(makeMouseEvent()) })
    expect(result.current.clickCount).toBe(3)
    expect(handler).toHaveBeenCalledTimes(1)
  })

  it('works without a handler (no-op, no throw)', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    expect(() => { act(() => { result.current.onClickWrapper()(makeMouseEvent()) }) }).not.toThrow()
    expect(result.current.clickCount).toBe(1)
  })

  it('reset re-enables the button and resets clickCount', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    const wrapped = result.current.onClickWrapper(handler, true)
    act(() => { wrapped(makeMouseEvent()) })
    expect(result.current.isLocked).toBe(true)
    act(() => { result.current.reset() })
    expect(result.current.isLocked).toBe(false)
    expect(result.current.clickCount).toBe(0)
  })

  it('handler fires again after reset', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const handler = vi.fn()
    act(() => { result.current.onClickWrapper(handler)(makeMouseEvent()) })
    act(() => { result.current.reset() })
    act(() => { result.current.onClickWrapper(handler)(makeMouseEvent()) })
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('isLocked is boolean and clickCount is cumulative — they are independent', () => {
    const { result } = renderHook(() => usePreventSpamClicks())
    const wrapped = result.current.onClickWrapper(undefined, true)
    act(() => { wrapped(makeMouseEvent()) })
    act(() => { wrapped(makeMouseEvent()) })
    // isLocked stays true after being set; clickCount keeps incrementing past 1
    expect(result.current.isLocked).toBe(true)
    expect(result.current.clickCount).toBe(2)
  })
})
