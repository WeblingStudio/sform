import React from 'react'
import type { OptionItem } from '../../types'

interface OptionsProps {
  mode: 'select' | 'radio'
  options: OptionItem[]
  // Radio mode only
  name?: string
  radioGroupId?: string
  radioValue?: string
  onChange?: React.ChangeEventHandler<HTMLInputElement>
}

/*
 * Callers pass encryptedOptions (from useEncryptedOptions) so every `.value`
 * attribute in the DOM is a session-unique UUID token, not the real option value.
 * SelectInput additionally withholds this component from the DOM entirely until
 * hasReceivedFocus is true, preventing cold HTML scraping of the option list.
 *
 * Internal helper — not exported from the library's public surface.
 */
export function Options({ mode, options, name, radioGroupId, radioValue, onChange }: OptionsProps) {
  if (mode === 'select') {
    return (
      <>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </>
    )
  }

  return (
    <>
      {options.map((opt, i) => {
        const inputId = `${radioGroupId}-${i}`
        return (
          <div key={opt.value} className="sform-radio-option">
            <input
              type="radio"
              id={inputId}
              name={name}
              value={opt.value}
              disabled={opt.disabled}
              checked={radioValue !== undefined ? radioValue === opt.value : undefined}
              onChange={onChange}
            />
            <label htmlFor={inputId}>{opt.label}</label>
          </div>
        )
      })}
    </>
  )
}
