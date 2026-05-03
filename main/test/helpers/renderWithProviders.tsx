import React from 'react'
import { render } from '@testing-library/react'
import type { RenderResult } from '@testing-library/react'
import { Form } from '../../src/ui/control/Form'
import { UserActionsProvider, useUserActionsContext } from '../../src/context/UserActionsContext'
import type { UserActionsContextValue } from '../../src/context/UserActionsContext'

type FormProps = React.ComponentPropsWithoutRef<typeof Form>

// Renders ui inside a <Form> with real providers — never mock own modules.
export function renderWithForm(ui: React.ReactNode, formProps: Omit<FormProps, 'children'> = {}): RenderResult {
  return render(<Form {...formProps}>{ui}</Form>)
}

// Captures UserActionsContext value into a ref so tests can read it after events.
// Returns the rendered result and a ref holding the latest context value.
export function renderWithUserActions(ui: React.ReactNode): RenderResult & { ctxRef: React.RefObject<UserActionsContextValue | null> } {
  const ctxRef = { current: null as UserActionsContextValue | null }

  function ContextCapture() {
    ctxRef.current = useUserActionsContext()
    return null
  }

  const result = render(
    <UserActionsProvider>
      <ContextCapture />
      {ui}
    </UserActionsProvider>
  )

  return { ...result, ctxRef }
}
