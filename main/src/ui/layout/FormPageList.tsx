import { useEffect, type ReactNode } from 'react'
import { useFormProgressContext } from '../../context/FormProgressContext'
import { useFormErrorsContext } from '../../context/FormErrorsContext'
import { joinClasses } from '../../utils/class'

export type PageProgressState = 'current' | 'visited' | 'enabled' | 'disabled'

export interface FormPageListItemProps {
  pageId: string
  label: string
  pageIndex: number
  progressState: PageProgressState
  hasErrors: boolean
  goToPage: () => void
}

interface FormPageListProps extends React.HTMLAttributes<HTMLDivElement> {
  renderItem: (props: FormPageListItemProps) => ReactNode
  allowForwardNavigation?: boolean
  className?: string
}

function getProgressState(
  pageIndex: number,
  currentPageIndex: number,
  furthestPageIndex: number,
  allowForwardNavigation: boolean
): PageProgressState {
  if (pageIndex === currentPageIndex) return 'current'
  if (pageIndex <= furthestPageIndex) return 'visited'
  if (allowForwardNavigation || pageIndex === furthestPageIndex + 1) return 'enabled'
  return 'disabled'
}

export function FormPageList({ renderItem, allowForwardNavigation = false, className }: FormPageListProps) {
  const progressCtx = useFormProgressContext()
  const errorsCtx = useFormErrorsContext()

  useEffect(() => {
    progressCtx?.setAllowForwardNavigation(allowForwardNavigation)
  }, [allowForwardNavigation, progressCtx?.setAllowForwardNavigation])

  if (!progressCtx || progressCtx.pages.length === 0) return null

  const errorEntries = errorsCtx?.getErrorEntries() ?? []
  const pageIndicesWithErrors = new Set(
    errorEntries
      .map(({ fieldId }) => progressCtx.getPageIndexForField(fieldId))
      .filter((index): index is number => index !== undefined)
  )

  return (
    <div className={joinClasses('sform-page-list', className)}>
      {progressCtx.pages.map((page, index) =>
        renderItem({
          pageId: page.id,
          label: page.label,
          pageIndex: index,
          progressState: getProgressState(index, progressCtx.currentPageIndex, progressCtx.furthestPageIndex, allowForwardNavigation),
          hasErrors: pageIndicesWithErrors.has(index),
          goToPage: () => progressCtx.goToPage(index),
        })
      )}
    </div>
  )
}
