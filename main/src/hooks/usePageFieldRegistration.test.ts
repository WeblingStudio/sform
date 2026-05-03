import React from 'react'
import { renderHook } from '@testing-library/react'
import { FormProgressProvider, useFormProgressContext } from '../context/FormProgressContext'
import { FormPageProvider } from '../context/FormPageContext'
import { usePageFieldRegistration } from './usePageFieldRegistration'
import type { PageConfig } from '../types'
import { describe, it, expect } from 'vitest'

function makeWrapper(pageId: string | null, withProgress = true) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    const inner = pageId !== null
      ? React.createElement(FormPageProvider, { value: pageId }, children)
      : children
    return withProgress
      ? React.createElement(FormProgressProvider, null, inner)
      : inner
  }
}

// Combined hook: registers a page, registers a field, then exposes the context
// for assertions — all sharing a single provider instance.
function useSetupWithPage(fieldId: string, pageConfig: PageConfig) {
  const ctx = useFormProgressContext()
  // Register the page on mount so getPageIndexForField has something to resolve against.
  React.useEffect(() => {
    ctx?.registerPage(pageConfig)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  usePageFieldRegistration(fieldId)
  return ctx
}

describe('usePageFieldRegistration', () => {
  it('is a no-op when outside FormPageContext', () => {
    const { result } = renderHook(
      () => {
        usePageFieldRegistration('name')
        return useFormProgressContext()
      },
      { wrapper: makeWrapper(null) }
    )
    expect(result.current?.getPageIndexForField('name')).toBeUndefined()
  })

  it('is a no-op when outside FormProgressContext', () => {
    expect(() => {
      renderHook(() => usePageFieldRegistration('name'), { wrapper: makeWrapper('page-1', false) })
    }).not.toThrow()
  })

  it('registers the field with the containing page on mount', () => {
    const page: PageConfig = { id: 'page-1', label: 'Step 1' }
    const { result } = renderHook(
      () => useSetupWithPage('email', page),
      { wrapper: makeWrapper('page-1') }
    )
    expect(result.current?.getPageIndexForField('email')).toBe(0)
  })

  it('maps distinct fields on different pages to their respective indices', () => {
    const pages: PageConfig[] = [
      { id: 'page-1', label: 'Step 1' },
      { id: 'page-2', label: 'Step 2' },
    ]

    function useSetupTwoFields() {
      const ctx = useFormProgressContext()
      React.useEffect(() => {
        ctx?.registerPage(pages[0]!)
        ctx?.registerPage(pages[1]!)
      // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [])
      usePageFieldRegistration('name')
      return ctx
    }

    // Field on page-1
    const { result: r1 } = renderHook(() => useSetupTwoFields(), { wrapper: makeWrapper('page-1') })
    expect(r1.current?.getPageIndexForField('name')).toBe(0)

    // Field on page-2
    const { result: r2 } = renderHook(() => useSetupTwoFields(), { wrapper: makeWrapper('page-2') })
    expect(r2.current?.getPageIndexForField('name')).toBe(1)
  })

  it('returns undefined for a field that was never registered', () => {
    const { result } = renderHook(
      () => useFormProgressContext(),
      { wrapper: makeWrapper(null) }
    )
    expect(result.current?.getPageIndexForField('unknown')).toBeUndefined()
  })
})
