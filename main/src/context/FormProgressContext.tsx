import React, { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react'
import type { PageConfig } from '../types'

export interface FormProgressContextValue {
  pages: readonly PageConfig[]
  currentPageIndex: number
  furthestPageIndex: number
  totalPageCount: number
  percentComplete: number
  isFirstPage: boolean
  isLastPage: boolean
  currentPage: PageConfig | undefined
  goToPage: (index: number) => void
  nextPage: () => void
  prevPage: () => void
  registerPage: (config: PageConfig) => void
  unregisterPage: (id: string) => void
  // Field-to-page registry — populated by usePageFieldRegistration on component mount.
  registerFieldOnPage: (fieldId: string, pageId: string) => void
  getPageIndexForField: (fieldId: string) => number | undefined
  getFieldIdsByPageIndex: (pageIndex: number) => string[]
  // Set to true when PageNavButton fires a next-click; reset to false on every successful
  // page change. Read by ErrorList (pageOnly prop) to decide when to surface page errors.
  hasAttemptedPageNavigation: boolean
  recordPageNavAttempt: () => void
  // When true, all pages are reachable regardless of furthestPageIndex.
  // Set by FormPageList via setAllowForwardNavigation; read by ProgressNode and goToPage.
  allowForwardNavigation: boolean
  setAllowForwardNavigation: (value: boolean) => void
}

const FormProgressContext = createContext<FormProgressContextValue | null>(null)

interface FormProgressProviderProps {
  children: React.ReactNode
}

export function FormProgressProvider({ children }: FormProgressProviderProps) {
  const [pages, setPages] = useState<PageConfig[]>([])
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [furthestPageIndex, setFurthestPageIndex] = useState(0)
  const [hasAttemptedPageNavigation, setHasAttemptedPageNavigation] = useState(false)
  const [allowForwardNavigation, setAllowForwardNavigation] = useState(false)

  const currentPageIndexRef = useRef(0)
  const furthestPageIndexRef = useRef(0)
  // Mirrors pages state synchronously so getPageIndexForField is stable ([] deps).
  const pagesRef = useRef<PageConfig[]>([])
  const fieldPageMapRef = useRef<Map<string, string>>(new Map())

  const totalPageCount = pages.length

  const registerPage = useCallback((config: PageConfig) => {
    setPages((prev) => {
      if (prev.some((p) => p.id === config.id)) return prev
      const next = [...prev, config]
      pagesRef.current = next
      return next
    })
  }, [])

  const unregisterPage = useCallback((id: string) => {
    setPages((prev) => {
      const next = prev.filter((p) => p.id !== id)
      pagesRef.current = next
      return next
    })
  }, [])

  const registerFieldOnPage = useCallback((fieldId: string, pageId: string) => {
    fieldPageMapRef.current.set(fieldId, pageId)
  }, [])

  const getPageIndexForField = useCallback((fieldId: string): number | undefined => {
    const pageId = fieldPageMapRef.current.get(fieldId)
    if (pageId === undefined) return undefined
    const index = pagesRef.current.findIndex((p) => p.id === pageId)
    return index === -1 ? undefined : index
  }, [])

  const goToPage = useCallback(
    (index: number) => {
      if (index < 0 || index >= totalPageCount) return
      if (!allowForwardNavigation && index > furthestPageIndexRef.current + 1) return

      if (index !== currentPageIndexRef.current) setHasAttemptedPageNavigation(false)
      currentPageIndexRef.current = index
      setCurrentPageIndex(index)

      if (index > furthestPageIndexRef.current) {
        furthestPageIndexRef.current = index
        setFurthestPageIndex(index)
      }
    },
    [totalPageCount, allowForwardNavigation]
  )

  const nextPage = useCallback(() => {
    goToPage(currentPageIndexRef.current + 1)
  }, [goToPage])

  const prevPage = useCallback(() => {
    goToPage(currentPageIndexRef.current - 1)
  }, [goToPage])

  const recordPageNavAttempt = useCallback(() => setHasAttemptedPageNavigation(true), [])

  const getFieldIdsByPageIndex = useCallback(
    (pageIndex: number): string[] => {
      const pageId = pagesRef.current[pageIndex]?.id
      if (!pageId) return []
      return Array.from(fieldPageMapRef.current.entries())
        .filter(([, pId]) => pId === pageId)
        .map(([fId]) => fId)
    },
    []
  )

  const value = useMemo<FormProgressContextValue>(
    () => ({
      pages,
      currentPageIndex,
      furthestPageIndex,
      totalPageCount,
      percentComplete: totalPageCount <= 1 ? 100 : (furthestPageIndex / (totalPageCount - 1)) * 100,
      isFirstPage: currentPageIndex === 0,
      isLastPage: currentPageIndex === totalPageCount - 1,
      currentPage: pages[currentPageIndex],
      goToPage,
      nextPage,
      prevPage,
      registerPage,
      unregisterPage,
      registerFieldOnPage,
      getFieldIdsByPageIndex,
      getPageIndexForField,
      hasAttemptedPageNavigation,
      recordPageNavAttempt,
      allowForwardNavigation,
      setAllowForwardNavigation,
    }),
    [pages, currentPageIndex, furthestPageIndex, totalPageCount, goToPage, nextPage, prevPage, registerPage, unregisterPage, registerFieldOnPage, getFieldIdsByPageIndex, getPageIndexForField, hasAttemptedPageNavigation, recordPageNavAttempt, allowForwardNavigation]
  )

  return <FormProgressContext.Provider value={value}>{children}</FormProgressContext.Provider>
}

// Returns null when used outside a <Form> — consumers degrade gracefully.
export function useFormProgressContext(): FormProgressContextValue | null {
  return useContext(FormProgressContext)
}
