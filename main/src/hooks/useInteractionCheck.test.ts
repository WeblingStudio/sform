import { describe, it, expect } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useInteractionCheck } from './useInteractionCheck'
import { makeFocusEvent, makeBlurEvent, makeChangeEvent } from '../../test/helpers/events'

describe('useInteractionCheck', () => {
  it('starts with hasReceivedFocus false', () => {
    const { result } = renderHook(() => useInteractionCheck())
    expect(result.current.hasReceivedFocus).toBe(false)
  })

  it('hasReceivedFocus sets to true on first trusted focus', () => {
    const { result } = renderHook(() => useInteractionCheck())
    act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
    expect(result.current.hasReceivedFocus).toBe(true)
  })

  it('hasReceivedFocus does not set on untrusted focus', () => {
    const { result } = renderHook(() => useInteractionCheck())
    act(() => { result.current.handlers.onFocus(makeFocusEvent(false)) })
    expect(result.current.hasReceivedFocus).toBe(false)
  })

  it('hasReceivedFocus is monotonic — does not reset on subsequent events', () => {
    const { result } = renderHook(() => useInteractionCheck())
    act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
    act(() => { result.current.handlers.onFocus(makeFocusEvent(false)) })
    expect(result.current.hasReceivedFocus).toBe(true)
  })

  describe('getInteractionState', () => {
    it('hasCompletedInteraction starts false', () => {
      const { result } = renderHook(() => useInteractionCheck())
      expect(result.current.getInteractionState().hasCompletedInteraction).toBe(false)
    })

    it('hasCompletedInteraction sets true after a full trusted focus → change → blur', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(true)) })
      expect(result.current.getInteractionState().hasCompletedInteraction).toBe(true)
    })

    it('hasCompletedInteraction does not set when blur is untrusted', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(false)) })
      expect(result.current.getInteractionState().hasCompletedInteraction).toBe(false)
    })

    it('hasCompletedInteraction does not set when change is untrusted', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(false)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(true)) })
      expect(result.current.getInteractionState().hasCompletedInteraction).toBe(false)
    })

    it('hasCompletedInteraction is monotonic — stays true after a subsequent untrusted session', () => {
      const { result } = renderHook(() => useInteractionCheck())
      // First session — trusted, sets hasCompletedInteraction
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(true)) })
      // Second session — untrusted blur
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(false)) })
      expect(result.current.getInteractionState().hasCompletedInteraction).toBe(true)
    })

    it('allTrusted starts true', () => {
      const { result } = renderHook(() => useInteractionCheck())
      expect(result.current.getInteractionState().allTrusted).toBe(true)
    })

    it('allTrusted becomes false when an untrusted change occurs', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onChange(makeChangeEvent(false)) })
      expect(result.current.getInteractionState().allTrusted).toBe(false)
    })

    it('allTrusted recovers to true after a fully trusted session following an untrusted one', () => {
      const { result } = renderHook(() => useInteractionCheck())
      // Untrusted session
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(false)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(true)) })
      expect(result.current.getInteractionState().allTrusted).toBe(false)
      // Fully trusted session
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(true)) })
      expect(result.current.getInteractionState().allTrusted).toBe(true)
    })

    it('allTrusted becomes false when blur itself is untrusted', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      act(() => { result.current.handlers.onBlur(makeBlurEvent(false)) })
      expect(result.current.getInteractionState().allTrusted).toBe(false)
    })

    it('reflects the post-onBlur state synchronously within the same handler call', () => {
      const { result } = renderHook(() => useInteractionCheck())
      act(() => { result.current.handlers.onFocus(makeFocusEvent(true)) })
      act(() => { result.current.handlers.onChange(makeChangeEvent(true)) })
      // Simulate reading getInteractionState() inside handleBlur, immediately after calling onBlur
      let stateAfterBlur: { hasCompletedInteraction: boolean; allTrusted: boolean } | undefined
      act(() => {
        result.current.handlers.onBlur(makeBlurEvent(true))
        stateAfterBlur = result.current.getInteractionState()
      })
      expect(stateAfterBlur?.hasCompletedInteraction).toBe(true)
    })
  })
})