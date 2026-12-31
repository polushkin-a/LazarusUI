// Numbers as people type them: other digits, a decimal comma, thousands apart.
import { numberFormat } from './intl'
import { clamp, stepBy } from './math'

/** Digits of the locale's own script as 0–9 ("٣" → "3"). */
export function latinDigits(text: string, locale?: string): string {
  const own = [...numberFormat(locale, { useGrouping: false }).format(9876543210)].reverse()
  if (own.length !== 10 || own[1] === '1') return text
  return [...text].map((c) => (own.includes(c) ? String(own.indexOf(c)) : c)).join('')
}

/** What stands before the decimals in a locale: "," or else ".", for a mark of its own too ("٫"). */
const decimalMark = (locale?: string) =>
  numberFormat(locale, { minimumFractionDigits: 1 }).format(1.5).includes(',') ? ',' : '.'

/** Spaces and apostrophes, and the Arabic mark: they set thousands apart and are never the decimal mark. */
const APART = "\\s\\u00a0\\u202f'’\\u066c"
const THOUSANDS = new RegExp(`(\\d)[${APART}](?=\\d{3}(?!\\d))`, 'g')

/** What a locale sets thousands apart with: "," in English, "." in German, a space in Russian. */
const groupMark = (locale?: string) =>
  latinDigits(numberFormat(locale).format(1234567), locale).replace(/\d/g, '').slice(0, 1)

/** Takes the marks a locale sets thousands apart with out of a number: those of `writeNumber`, wherever they stand. */
export const ungroup = (text: string, locale?: string): string => {
  const mark = groupMark(locale)
  return text.replace(new RegExp(`[${APART}${mark === '.' || mark === ',' ? mark : ''}]`, 'g'), '')
}

/** Thousands set apart: a group of one to three digits, not a zero, and then groups of three. */
const GROUPED = /^[1-9]\d{0,2}([.,])\d{3}(\1\d{3})*$/

/** Digits with the points and commas between them → the same with a decimal point only. */
function plain(num: string, locale?: string): string {
  const marks: string[] = num.match(/[.,]/g) ?? []
  const last = marks.at(-1)
  const once = marks.indexOf(last as string) === marks.length - 1
  const own = decimalMark(locale)
  // Thousands and no decimals: "1.234.567" anywhere, "1.234" only where the locale writes it so.
  if (GROUPED.test(num) && (!once || (last !== own && last === groupMark(locale)))) return num.replace(/[.,]/g, '')
  const count = (mark: string) => marks.filter((m) => m === mark).length
  const other = own === '.' ? ',' : '.'
  // Of two marks the locale's own is the decimal one, unless it stands there more than once ("1,234,567.8" in German).
  // One alone is decimal in every language: a keypad has a point.
  const point = count(own) && count(other) ? (count(own) === 1 ? own : other) : once ? last : own
  return num.replace(point === '.' ? /,/g : /\./g, '').replace(',', '.')
}

/**
 * The number in a typed text, written the locale's way: "1.234,5" is 1234.5 in German and Russian, and 1.2345 in
 * English, where "1,234.5" is 1234.5. One mark alone can be the decimal one in every language ("1.5" and "1,5").
 * Letters around the number (a unit) don't matter. `null` when there is no number.
 *
 * `written`: the text is one that `writeNumber` wrote and someone has since changed, so the locale's marks between
 * thousands mean nothing, however many digits now stand between them ("1,234" with a 5 typed after it is 12345).
 */
export function parseNumber(text: string, locale?: string, written = false): number | null {
  // Out go the marks of a text's direction and what sets thousands apart; minus signs of any kind become "-", and a
  // decimal mark of the locale's own ("٫") a ".".
  const s = latinDigits(written ? ungroup(text, locale) : text, locale)
    .replace(/[\u200e\u200f\u061c]/g, '')
    .replace(/[\u2212\u2013\uFF0D]/g, '-')
    .replace(THOUSANDS, '$1')
    .replace(/\u066b/g, '.')
  const m = /(-\s*)?([.,]?\d(?:[\d.,]*\d)?)/.exec(s)
  if (!m) return null
  const n = Number.parseFloat(plain(m[2] as string, locale))
  return m[1] ? -n : n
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
