// Date-only utilities for <input type="date">.
//
// Design rule: ISO date strings ("YYYY-MM-DD") are the canonical representation
// throughout this module. Range comparisons use plain string ordering (ISO format
// is zero-padded and therefore lexicographically sortable), which avoids all
// timezone arithmetic. The only place a Date object is produced is parseDateValue,
// which is exposed purely for consumer convenience — it is never used internally.

export interface DateValues {
  // The raw value from the input ("YYYY-MM-DD") or empty string when cleared.
  rawValue: string
  // Local-midnight Date for the selected calendar date, or null when empty/invalid.
  // Built with new Date(year, month-1, day) — local time — because a date-only field
  // has no time component and "Jan 15" should mean Jan 15 in the user's locale.
  dateValue: Date | null
  // True when rawValue is a valid calendar date that falls within [min, max].
  // Always true when min/max are absent; always false when rawValue is empty.
  isValid: boolean
}

// Parses a "YYYY-MM-DD" string to a local-midnight Date.
//
// Uses the Date(year, month, day) constructor (local time) rather than
// new Date("YYYY-MM-DD") — the string form is treated as UTC midnight by the
// spec, which shifts the calendar date in negative-offset timezones (e.g. UTC-5
// would see Jan 14 23:00, rendering as Jan 14 after .toLocaleDateString()).
//
// Validates via a component round-trip so invalid calendar dates (Feb 30,
// Apr 31, etc.) correctly return null rather than rolling over.
export function parseDateValue(raw: string): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null

  const year  = parseInt(raw.slice(0, 4), 10)
  const month = parseInt(raw.slice(5, 7), 10)
  const day   = parseInt(raw.slice(8, 10), 10)

  const date = new Date(year, month - 1, day)

  // Round-trip check: JS silently rolls over invalid dates (Feb 30 → Mar 1/2).
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return null
  }

  return date
}

// Converts a Date or string to a "YYYY-MM-DD" ISO string.
//
// For Date objects, uses LOCAL time components (.getFullYear / .getMonth / .getDate)
// so that "today" means today in the user's timezone, not a potentially different
// UTC calendar date. For strings, slices the first 10 characters — handles both
// pure "YYYY-MM-DD" and full ISO datetime strings.
export function toISODateString(date: Date | string): string {
  if (typeof date === 'string') return date.slice(0, 10)

  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

// Returns true when isoDate falls within the optional [minISO, maxISO] bounds.
//
// Uses string comparison only — no Date arithmetic, no timezone exposure.
// ISO "YYYY-MM-DD" strings are zero-padded and compare correctly as strings.
export function isInDateRange(isoDate: string, minISO?: string, maxISO?: string): boolean {
  if (minISO && isoDate < minISO) return false
  if (maxISO && isoDate > maxISO) return false
  return true
}

// Derives all representations from a raw input value and optional range bounds.
export function computeDateValues(rawValue: string, minISO?: string, maxISO?: string): DateValues {
  const dateValue = parseDateValue(rawValue)
  const isValid = dateValue !== null && isInDateRange(rawValue, minISO, maxISO)
  return { rawValue, dateValue, isValid }
}
