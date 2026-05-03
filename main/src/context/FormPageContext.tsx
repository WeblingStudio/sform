import { createContext, useContext } from 'react'

// Provides the pageId of the nearest enclosing <FormPage> to its descendants.
// null when rendered outside a <FormPage>.
const FormPageContext = createContext<string | null>(null)

export const FormPageProvider = FormPageContext.Provider

export function useFormPageContext(): string | null {
  return useContext(FormPageContext)
}
