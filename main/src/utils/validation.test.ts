import { describe, it, expect } from 'vitest'
import { oneOf, subsetOf, requireAtLeastOne } from './validation'
import type { OptionItem } from '../types'

const OPTIONS: OptionItem[] = [
  { label: 'Apple', value: 'apple' },
  { label: 'Banana', value: 'banana' },
  { label: 'Cherry', value: 'cherry' },
]

describe('oneOf', () => {
  const validate = oneOf(OPTIONS)

  it('returns null for a valid option value', () => {
    expect(validate('apple', {})).toBeNull()
  })

  it('returns null for every valid option', () => {
    expect(validate('banana', {})).toBeNull()
    expect(validate('cherry', {})).toBeNull()
  })

  it('returns error for an unknown string value', () => {
    expect(validate('mango', {})).not.toBeNull()
  })

  it('returns error for a non-string value', () => {
    expect(validate(42, {})).not.toBeNull()
    expect(validate(null, {})).not.toBeNull()
    expect(validate([], {})).not.toBeNull()
  })

  it('returns error for an empty string', () => {
    expect(validate('', {})).not.toBeNull()
  })

  it('uses the default error message', () => {
    expect(validate('mango', {})).toBe('Please select a valid option.')
  })

  it('uses a custom error message when provided', () => {
    const customValidate = oneOf(OPTIONS, 'Pick one')
    expect(customValidate('mango', {})).toBe('Pick one')
  })
})

describe('subsetOf', () => {
  const validate = subsetOf(OPTIONS)

  it('returns null for a full valid subset', () => {
    expect(validate(['apple', 'banana'], {})).toBeNull()
  })

  it('returns null for a single valid value', () => {
    expect(validate(['cherry'], {})).toBeNull()
  })

  it('returns null for an empty array (combine with requireAtLeastOne for min selection)', () => {
    expect(validate([], {})).toBeNull()
  })

  it('returns error when any value is unknown', () => {
    expect(validate(['apple', 'mango'], {})).not.toBeNull()
  })

  it('returns error for a fully unknown array', () => {
    expect(validate(['mango', 'grape'], {})).not.toBeNull()
  })

  it('returns error for a non-array value', () => {
    expect(validate('apple', {})).not.toBeNull()
    expect(validate(null, {})).not.toBeNull()
  })

  it('uses default error message', () => {
    expect(validate(['mango'], {})).toBe('One or more selections are invalid.')
  })

  it('uses a custom error message when provided', () => {
    const customValidate = subsetOf(OPTIONS, 'Invalid selection')
    expect(customValidate(['mango'], {})).toBe('Invalid selection')
  })
})

describe('requireAtLeastOne', () => {
  const validate = requireAtLeastOne()

  it('returns null for a non-empty array', () => {
    expect(validate(['apple'], {})).toBeNull()
  })

  it('returns null for a non-empty string', () => {
    expect(validate('true', {})).toBeNull()
  })

  it('returns null for any non-empty string', () => {
    expect(validate('any value', {})).toBeNull()
  })

  it('returns error for an empty array', () => {
    expect(validate([], {})).not.toBeNull()
  })

  it('returns error for an empty string', () => {
    expect(validate('', {})).not.toBeNull()
  })

  it('returns error for a whitespace-only string', () => {
    expect(validate('   ', {})).not.toBeNull()
  })

  it('returns error for null', () => {
    expect(validate(null, {})).not.toBeNull()
  })

  it('returns error for undefined', () => {
    expect(validate(undefined, {})).not.toBeNull()
  })

  it('uses default error message', () => {
    expect(validate([], {})).toBe('At least one selection is required.')
  })

  it('uses a custom error message when provided', () => {
    const customValidate = requireAtLeastOne('Choose at least one')
    expect(customValidate([], {})).toBe('Choose at least one')
  })
})
