import { describe, it, expect } from 'vitest'
import { joinClasses } from './class'

describe('joinClasses', () => {
  it('joins multiple truthy strings with a space', () => {
    expect(joinClasses('a', 'b', 'c')).toBe('a b c')
  })

  it('filters out false', () => {
    expect(joinClasses('a', false, 'b')).toBe('a b')
  })

  it('filters out null', () => {
    expect(joinClasses('a', null, 'b')).toBe('a b')
  })

  it('filters out undefined', () => {
    expect(joinClasses('a', undefined, 'b')).toBe('a b')
  })

  it('filters out empty string', () => {
    expect(joinClasses('a', '', 'b')).toBe('a b')
  })

  it('returns empty string when all args are falsy', () => {
    expect(joinClasses(false, null, undefined, '')).toBe('')
  })

  it('returns empty string with no args', () => {
    expect(joinClasses()).toBe('')
  })

  it('returns single class unchanged', () => {
    expect(joinClasses('sform-field')).toBe('sform-field')
  })
})
