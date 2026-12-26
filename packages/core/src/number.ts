// Numbers as people type them: other digits, a decimal comma, thousands apart.
import { numberFormat } from './intl'
import { clamp, stepBy } from './math'

/** Digits of the locale's own script as 0–9 ("٣" → "3"). */
export function latinDigits(text: string, locale?: string): string {
  const own = [...numberFormat(locale, { useGrouping: false }).format(9876543210)].reverse()
  if (own.length !== 10 || own[1] === '1') return text
  return [...text].map((c) => (own.includes(c) ? String(own.indexOf(c)) : c)).join('')
}

/** What stands before the decimals in a locale: "." or ",". */
const decimalMark = (locale?: string) =>
  latinDigits(numberFormat(locale, { minimumFractionDigits: 1 }).format(1.5), locale).replace(/\d/g, '')

/** Spaces and apostrophes, and the Arabic mark: they set thousands apart and are never the decimal mark. */
const APART = "\\s\\u00a0\\u202f'’\\u066c"
const THOUSANDS = new RegExp(`(\\d)[${APART}](?=\\d{3}(?!\\d))`, 'g')

/** Takes the marks a locale sets thousands apart with out of a number: those of `writeNumber`, wherever they stand. */
export const ungroup = (text: string, locale?: string): string => {
  const mark = latinDigits(numberFormat(locale).format(1234567), locale).replace(/\d/g, '').slice(0, 1)
  return text.replace(new RegExp(`[${APART}${mark === '.' || mark === ',' ? mark : ''}]`, 'g'), '')
}

/** Thousands set apart: a group of one to three digits, not a zero, and then groups of three. */
const GROUPED = {
  '.': /(^|\D)[1-9]\d{0,2}(\.\d{3})+(?!\d)/,
  ',': /(^|\D)[1-9]\d{0,2}(,\d{3})+(?!\d)/,
}

/**
 * The number in a typed text, written the locale's way or with a decimal point: "1 234,5" and "1.234,5" are 1234.5 in
 * German, and so is "1234.5"; in English "1,234.5" is, and "1,5" is 1.5. Letters around it (a unit) don't matter.
 * `null` when there is no number.
 *
 * `written`: the text is one that `writeNumber` wrote and someone has since changed, so the locale's marks between
 * thousands mean nothing, however many digits now stand between them ("1,234" with a 5 typed after it is 12345).
 */
export function parseNumber(text: string, locale?: string, written = false): number | null {
  const mark = decimalMark(locale)
  // Minus signs of any kind to "-", and what sets thousands apart out.
  let s = latinDigits(written ? ungroup(text, locale) : text, locale)
    .replace(/[\u2212\u2013\uFF0D]/g, '-')
    .replace(THOUSANDS, '$1')
  // The other mark sets thousands apart ("1.234" in German, "1,234" in English) unless it can't ("1.5", "0,125",
  // "1234.567"): then a lone one was meant as the decimal mark.
  if (mark === '.') {
    if (/^[^.,]*,\d[^.,]*$/.test(s) && !GROUPED[','].test(s)) s = s.replace(',', '.')
    s = s.replace(/,/g, '')
  } else {
    if (s.includes(mark) || GROUPED['.'].test(s)) s = s.replace(/\./g, '')
    s = s.replace(mark, '.')
  }
  const m = /(-\s*)?(\d+\.?\d*|\.\d+)/.exec(s)
  return m ? Number(`${m[1] ? '-' : ''}${m[2]}`) : null
}

/** A number typed over one that `String` wrote, as a stepper's is: "1.234" is that number in every locale, and the rest
 * ("1,5", "7 px") reads as `parseNumber` does. */
export function numberOf(text: string, locale?: string): number | null {
  const n = Number(text)
  // `Number` reads "Infinity" too, which is no number to set a control to.
  return text.trim() === '' || !Number.isFinite(n) ? parseNumber(text, locale) : n
}

export interface NumberFormat {
  /** Writes and reads numbers this way ("de" → 1.234,5). Default: the platform's. */
  locale?: string
  /** Decimals and thousands, as in `Intl.NumberFormat`. A typed number is rounded to `maximumFractionDigits`. */
  format?: Pick<Intl.NumberFormatOptions, 'minimumFractionDigits' | 'maximumFractionDigits' | 'useGrouping'>
}

/** A number the way the locale writes it; nothing for `null`. */
export const writeNumber = (v: number | null, { locale, format }: NumberFormat): string =>
  v === null
    ? ''
    : numberFormat(locale, { ...format, maximumFractionDigits: format?.maximumFractionDigits ?? 20 }).format(v)

/** A typed number as a field reads it, within its limits: `null` for an empty text, `was` for one that is no number.
 * `written`: see `parseNumber`. */
export function readNumber(
  text: string,
  was: number | null,
  { locale, format, min, max }: NumberFormat & { min: number; max: number },
  written = false,
): number | null {
  if (text.trim() === '') return null
  const n = parseNumber(text, locale, written)
  if (n === null) return was
  const d = format?.maximumFractionDigits
  return clamp(d === undefined ? n : Number(n.toFixed(d)), min, max)
}

/** A field's number a step on; an empty field starts at 0, or at the limit nearest to it. */
export const stepNumber = (v: number | null, d: number, min: number, max: number): number =>
  v === null ? clamp(0, min, max) : stepBy(v, d, min, max)
