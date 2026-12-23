// Numbers as people type them: other digits, a decimal comma, thousands apart.
import { clamp, stepBy } from './math'

/** Digits of the locale's own script as 0–9 ("٣" → "3"). */
export function latinDigits(text: string, locale?: string): string {
  const own = [...new Intl.NumberFormat(locale, { useGrouping: false }).format(9876543210)].reverse()
  if (own.length !== 10 || own[1] === '1') return text
  return [...text].map((c) => (own.includes(c) ? String(own.indexOf(c)) : c)).join('')
}

/** What stands before the decimals in a locale: "." or ",". */
const decimalMark = (locale?: string) =>
  latinDigits(new Intl.NumberFormat(locale, { minimumFractionDigits: 1 }).format(1.5), locale).replace(/\d/g, '')

/**
 * The number in a typed text, written the locale's way or with a decimal point: "1 234,5" and "1.234,5" are 1234.5 in
 * German, and so is "1234.5". Letters around it (a unit) don't matter. `null` when there is no number.
 */
export function parseNumber(text: string, locale?: string): number | null {
  const mark = decimalMark(locale)
  // Minus signs of any kind to "-", and the spaces and apostrophes that set thousands apart out.
  let s = latinDigits(text, locale)
    .replace(/[\u2212\u2013\uFF0D]/g, '-')
    .replace(/(\d)[\s\u00a0\u202f'’](?=\d{3}(?!\d))/g, '$1')
  if (mark !== '.') {
    // "." sets thousands apart here ("1.234") unless it can't ("1.5", "0.125"): then it was meant as a decimal point.
    const grouped = /\d{1,3}(\.\d{3})+(?!\d)/
    if (s.includes(mark) || (grouped.test(s) && !/(^|\D)0\.\d/.test(s))) s = s.replace(/\./g, '')
    s = s.replace(mark, '.')
  } else s = s.replace(/,/g, '')
  const m = /(-\s*)?(\d+\.?\d*|\.\d+)/.exec(s)
  return m ? Number(`${m[1] ? '-' : ''}${m[2]}`) : null
}

export interface NumberFormat {
  /** Writes and reads numbers this way ("de" → 1.234,5). Default: the platform's. */
  locale?: string
  /** Decimals and thousands, as in `Intl.NumberFormat`. A typed number is rounded to `maximumFractionDigits`. */
  format?: Pick<Intl.NumberFormatOptions, 'minimumFractionDigits' | 'maximumFractionDigits' | 'useGrouping'>
}

/** A number the way the locale writes it; nothing for `null`. */
export const writeNumber = (v: number | null, { locale, format }: NumberFormat): string =>
  v === null ? '' : new Intl.NumberFormat(locale, { maximumFractionDigits: 20, ...format }).format(v)

/** A typed number as a field reads it, within its limits: `null` for an empty text, `was` for one that is no number. */
export function readNumber(
  text: string,
  was: number | null,
  { locale, format, min, max }: NumberFormat & { min: number; max: number },
): number | null {
  if (text.trim() === '') return null
  const n = parseNumber(text, locale)
  if (n === null) return was
  const d = format?.maximumFractionDigits
  return clamp(d === undefined ? n : Number(n.toFixed(d)), min, max)
}

/** A field's number a step on; an empty field starts at 0, or at the limit nearest to it. */
export const stepNumber = (v: number | null, d: number, min: number, max: number): number =>
  v === null ? clamp(0, min, max) : stepBy(v, d, min, max)
