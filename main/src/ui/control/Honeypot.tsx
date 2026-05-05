import React, { useEffect } from 'react'
import { useUserActionsContext } from '../../context/UserActionsContext'

interface HoneypotProps {
  // Must NOT be 'honeypot', 'hp', or any obvious trap identifier.
  // If multiple forms exist on one page, each <Honeypot> must use a unique fieldName
  // to avoid duplicate id attributes in the DOM.
  fieldName?: string
}

// Inline styles are intentional here — a CSS class name like `.sform-offscreen` is
// detectable by bots that parse stylesheets. Inline styles require runtime DOM inspection.
const hiddenStyle: React.CSSProperties = {
  position: 'absolute',
  left: '-9999px',
  top: 'auto',
  width: '1px',
  height: '1px',
  overflow: 'hidden',
}

export function Honeypot({ fieldName = 'sform-default-value' }: HoneypotProps) {
  // Label text matches the field name so bots that parse label text see a realistic field
  const labelText = fieldName.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
  const userActionsCtx = useUserActionsContext()

  // Register field name on mount so useSecureSubmit can check the submit value directly,
  // catching bots that set input.value without triggering onChange.
  useEffect(() => {
    userActionsCtx?.registerHoneypotField(fieldName)
  }, [])

  return (
    // aria-hidden: real users must never know this field exists.
    // tabIndex on the input prevents keyboard navigation from reaching it.
    <div style={hiddenStyle} aria-hidden="true">
      <label htmlFor={fieldName}>{labelText}</label>
      <input
        type="text"
        id={fieldName}
        name={fieldName}
        tabIndex={-1}
        autoComplete="off"
        onChange={() => userActionsCtx?.reportHoneypotFill(fieldName)}
      />
    </div>
  )
}
