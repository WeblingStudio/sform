import { type ReactNode, useLayoutEffect } from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { FormPageProvider } from '../../context/FormPageContext'
import { joinClasses } from '../../utils/class'

interface FormPageProps {
  pageId: string
  label: string
  children: ReactNode
  className?: string
}

export function FormPage({ pageId, label, children, className }: FormPageProps) {
  const ctx = useFormProgressContext()
  const registerPage = ctx?.registerPage
  const unregisterPage = ctx?.unregisterPage

  useLayoutEffect(() => {
    if (!registerPage || !unregisterPage) return
    registerPage({ id: pageId, label })
    return () => unregisterPage(pageId)
  }, [registerPage, unregisterPage, pageId, label])

  // Outside a <Form> or single page: render unconditionally.
  if (!ctx || ctx.totalPageCount <= 1) {
    return (
      <FormPageProvider value={pageId}>
        <div className={joinClasses('sform-page', className)}>{children}</div>
      </FormPageProvider>
    )
  }

  // Multi-page form: render only if this page is active.
  const pageIndex = ctx.pages.findIndex((p) => p.id === pageId)
  if (pageIndex === -1 || pageIndex !== ctx.currentPageIndex) return null

  return (
    <FormPageProvider value={pageId}>
      <div className={joinClasses('sform-page', className)}>{children}</div>
    </FormPageProvider>
  )
}
