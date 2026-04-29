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
 * FUTURE SECURITY: Option values will be encrypted at render time and replaced
 * with opaque tokens. The real value will only be recovered via a user-triggered
 * onChange event through useSecureSubmit. Options will also be withheld from the
 * DOM entirely until a user-triggered interaction (onFocus/onClick) fires on the
 * parent control — preventing programmatic scraping.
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
