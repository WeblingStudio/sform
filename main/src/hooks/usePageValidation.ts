import { useCallback } from 'react'
import { useFormProgressContext } from '../context/FormProgressContext'
import { useFormErrorsContext } from '../context/FormErrorsContext'

// Internal — used by PageNavButton to validate the current page's fields before navigation.
export function usePageValidation() {
  const progressCtx = useFormProgressContext()
  const errorsCtx = useFormErrorsContext()

  // Runs validation for every field registered on the current page.
  // Updates error state in FormErrorsContext (making inline errors visible).
  // Returns true if all fields pass.
  const validateCurrentPage = useCallback((): boolean => {
    if (!progressCtx || !errorsCtx) return true

    const fieldIds = progressCtx.getFieldIdsByPageIndex(progressCtx.currentPageIndex)
    const { formValues } = errorsCtx

    let isClean = true
    for (const fieldId of fieldIds) {
      const error = errorsCtx.validate(fieldId, formValues[fieldId] ?? '', formValues)
      if (error !== null) isClean = false
    }
    return isClean
  }, [progressCtx, errorsCtx])

  return { validateCurrentPage }
}
