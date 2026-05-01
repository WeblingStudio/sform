import type React from 'react'

// jsdom sets isTrusted as non-configurable on real Event instances, so we use
// plain object mocks instead. Hooks only read e.nativeEvent.isTrusted and
// e.currentTarget.value — the minimal shape is sufficient.

export function makeFocusEvent(isTrusted: boolean): React.FocusEvent<HTMLInputElement> {
  return { nativeEvent: { isTrusted } } as unknown as React.FocusEvent<HTMLInputElement>
}

export function makeBlurEvent(isTrusted: boolean): React.FocusEvent<HTMLInputElement> {
  return { nativeEvent: { isTrusted } } as unknown as React.FocusEvent<HTMLInputElement>
}

export function makeChangeEvent(isTrusted: boolean, value = ''): React.ChangeEvent<HTMLInputElement> {
  const el = Object.assign(document.createElement('input'), { value })
  return { nativeEvent: { isTrusted }, currentTarget: el } as unknown as React.ChangeEvent<HTMLInputElement>
}
