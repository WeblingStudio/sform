export interface CurrencyFormatOptions {
  allowNegative?: boolean
  wholeDollarsOnly?: boolean
}

export interface CurrencyValues {
  rawText: string
  displayValue: string
  numericValue: number | null
}

// Allows digits, commas, one decimal point, and an optional leading minus sign.
// Enforces a two-decimal cap (or no decimal for wholeDollarsOnly).
export function sanitizeCurrencyInput(raw: string, opts: CurrencyFormatOptions = {}): string {
  const { allowNegative = false, wholeDollarsOnly = false } = opts

  const isNegative = allowNegative && raw.trimStart().startsWith('-')

  // Keep only digits, commas, and periods
  let result = raw.replace(/[^\d,.]/g, '')

  // Collapse multiple decimal points — keep only the first
  const firstDot = result.indexOf('.')
  if (firstDot !== -1) {
    result = result.slice(0, firstDot + 1) + result.slice(firstDot + 1).replace(/\./g, '')
  }

  if (wholeDollarsOnly) {
    // Drop everything from the decimal point onward
    const dotIdx = result.indexOf('.')
    if (dotIdx !== -1) result = result.slice(0, dotIdx)
  } else {
    // Cap at two decimal places
    const dotIdx = result.indexOf('.')
    if (dotIdx !== -1) result = result.slice(0, dotIdx + 3)
  }

  return isNegative && result.length > 0 ? '-' + result : result
}

// Parses a raw or display string to a number.
// Strips currency symbols, commas, and whitespace before parsing.
export function parseCurrencyValue(raw: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '').trim()
  if (!cleaned || cleaned === '-' || cleaned === '.') return null
  const num = parseFloat(cleaned)
  return isNaN(num) ? null : num
}

// Formats a number to a locale-aware display string (e.g. 1234.5 → "1,234.50").
// Does not include the currency symbol — the component renders that separately.
export function formatCurrencyDisplay(value: number, opts: CurrencyFormatOptions = {}): string {
  const { wholeDollarsOnly = false } = opts
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: wholeDollarsOnly ? 0 : 2,
    maximumFractionDigits: wholeDollarsOnly ? 0 : 2,
  }).format(value)
}

// Removes comma grouping separators so the user can edit the raw number.
// Preserves the sign, digits, and decimal point.
export function stripCurrencyFormatting(display: string): string {
  return display.replace(/,/g, '')
}

// Derives all three representations from a raw input string.
// rawText  — the sanitized input as typed
// displayValue — the formatted string that would appear after blur
// numericValue — the parsed number, or null if input is empty / incomplete
export function computeCurrencyValues(rawText: string, opts: CurrencyFormatOptions = {}): CurrencyValues {
  const numericValue = parseCurrencyValue(rawText)
  const displayValue = numericValue !== null ? formatCurrencyDisplay(numericValue, opts) : ''
  return { rawText, displayValue, numericValue }
}
