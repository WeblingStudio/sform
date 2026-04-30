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
}

const FormProgressContext = createContext<FormProgressContextValue | null>(null)

interface FormProgressProviderProps {
  children: React.ReactNode
}

export function FormProgressProvider({ children }: FormProgressProviderProps) {
  const [pages, setPages] = useState<PageConfig[]>([])
  const [currentPageIndex, setCurrentPageIndex] = useState(0)
  const [furthestPageIndex, setFurthestPageIndex] = useState(0)

  const currentPageIndexRef = useRef(0)
  const furthestPageIndexRef = useRef(0)

  const totalPageCount = pages.length

  const registerPage = useCallback((config: PageConfig) => {
    setPages((prev) => {
      if (prev.some((p) => p.id === config.id)) return prev
      return [...prev, config]
    })
  }, [])

  const unregisterPage = useCallback((id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id))
  }, [])

  const goToPage = useCallback(
    (index: number) => {
      if (index < 0 || index >= totalPageCount) return
      if (index > furthestPageIndexRef.current + 1) return

      currentPageIndexRef.current = index
      setCurrentPageIndex(index)

      if (index > furthestPageIndexRef.current) {
        furthestPageIndexRef.current = index
        setFurthestPageIndex(index)
      }
    },
    [totalPageCount]
  )

  const nextPage = useCallback(() => {
    goToPage(currentPageIndexRef.current + 1)
  }, [goToPage])

  const prevPage = useCallback(() => {
    goToPage(currentPageIndexRef.current - 1)
  }, [goToPage])

  const value = useMemo<FormProgressContextValue>(
    () => ({
      pages,
      currentPageIndex,
      furthestPageIndex,
      totalPageCount,
      percentComplete: totalPageCount <= 1 ? 100 : (currentPageIndex / (totalPageCount - 1)) * 100,
      isFirstPage: currentPageIndex === 0,
      isLastPage: currentPageIndex === totalPageCount - 1,
      currentPage: pages[currentPageIndex],
      goToPage,
      nextPage,
      prevPage,
      registerPage,
      unregisterPage,
    }),
    [pages, currentPageIndex, furthestPageIndex, totalPageCount, goToPage, nextPage, prevPage, registerPage, unregisterPage]
  )

  return <FormProgressContext.Provider value={value}>{children}</FormProgressContext.Provider>
}

// Returns null when used outside a <Form> — consumers degrade gracefully.
export function useFormProgressContext(): FormProgressContextValue | null {
  return useContext(FormProgressContext)
}
