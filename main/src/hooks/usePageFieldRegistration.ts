import { useEffect } from 'react'
import { useFormPageContext } from '../context/FormPageContext'
import { useFormProgressContext } from '../context/FormProgressContext'

// Registers a field with FormProgressContext so ErrorRefLink can navigate to
// the correct page without requiring the consumer to pass onNavigate callbacks.
// No-op when called outside a <FormPage> or outside a <Form>.
export function usePageFieldRegistration(fieldId: string): void {
  const pageId = useFormPageContext()
  const registerFieldOnPage = useFormProgressContext()?.registerFieldOnPage

  useEffect(() => {
    if (pageId === null || registerFieldOnPage === undefined) return
    registerFieldOnPage(fieldId, pageId)
  }, [fieldId, pageId, registerFieldOnPage])
}
