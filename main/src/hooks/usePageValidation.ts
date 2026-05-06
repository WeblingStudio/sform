import { useCallback } from 'react'
import { useFormProgressContext } from '../context/FormProgressContext'
import { useFormErrorsContext } from '../context/FormErrorsContext'

interface PageValidationResult {
  isClean: boolean
  pageErrors: Array<{ fieldId: string; label: string }>
}

// Internal — used by PageNavButton to validate the current page's fields before navigation.
export function usePageValidation() {
  const progressCtx = useFormProgressContext()
  const errorsCtx = useFormErrorsContext()

  // Runs validation for every field registered on the current page.
  // Updates error state in FormErrorsContext (making inline errors visible).
  // Returns errors synchronously from validate() return values — do not read
  // errorsCtx.getErrorEntries() here since context state has not re-rendered yet.
  const validateCurrentPage = useCallback((): PageValidationResult => {
    if (!progressCtx || !errorsCtx) return { isClean: true, pageErrors: [] }

    const fieldIds = progressCtx.getFieldIdsByPageIndex(progressCtx.currentPageIndex)
    const { formValues } = errorsCtx
    const pageErrors: Array<{ fieldId: string; label: string }> = []

    for (const fieldId of fieldIds) {
      const error = errorsCtx.validate(fieldId, formValues[fieldId] ?? '', formValues)
      if (error !== null) pageErrors.push({ fieldId, label: error.label })
    }

    return { isClean: pageErrors.length === 0, pageErrors }
  }, [progressCtx, errorsCtx])

  return { validateCurrentPage }
}
