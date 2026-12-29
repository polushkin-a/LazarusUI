// A date as people type and read it: the locale's way, or by a pattern of the app's own ("dd.MM.yyyy", "d MMM yyyy").
import { type DayLimits, type DayParts, dayOff, dayParts, formatDay, isoDay } from './calendar'
import { dateFormat, numberFormat } from './intl'
import { latinDigits } from './number'

/** How a date field writes its day. */
export interface DayFormat {
  locale?: string
  /**
   * A pattern in place of the locale's own order: `d` `dd` the day, `M` `MM` the month, `MMM` `MMMM` its short and full
   * name, `yy` `yyyy` the year; the rest stands as it is, letters in quotes (`d 'de' MMMM`). One without all three
   * parts is no date, and is passed over.
   */
  format?: string
}
type Key = keyof DayParts
type Piece = { key: Key; len: number } | string

/** The parts of a pattern and what stands between them, or `null` when it does not make a whole date. */
function pieces(format?: string): Piece[] | null {
  const out = (format?.match(/'[^']*'|d+|[Mm]+|y+|[^dMmy']+/g) ?? []).map((s): Piece => {
    const key = s[0]?.toLowerCase()
    return key === 'd' || key === 'm' || key === 'y' ? { key, len: s.length } : s.replace(/'/g, '')
  })
  const keys = out.flatMap((p) => (typeof p === 'string' ? [] : p.key))
  return keys.length === 3 && new Set(keys).size === 3 ? out : null
}

/** The order a date is written in ("dmy", "mdy", "ymd") and how it looks, for a placeholder: `dd.mm.yyyy`. */
export function dayOrder({ locale, format }: DayFormat): { order: Key[]; pattern: string; named: boolean } {
  const own = pieces(format)
  if (own) {
    return {
      order: own.flatMap((p) => (typeof p === 'string' ? [] : p.key)),
      pattern: own.map((p) => (typeof p === 'string' ? p : p.key.repeat(p.len))).join(''),
      named: own.some((p) => typeof p !== 'string' && p.key === 'm' && p.len > 2),
    }
  }
  // Read off a date whose parts can't be mistaken for one another.
  const shown = latinDigits(formatDay('2001-11-22', locale), locale).replace(/[\u200e\u200f\u061c]/g, '')
  const at = { d: shown.indexOf('22'), m: shown.indexOf('11'), y: shown.indexOf('2001') }
  const order = (['d', 'm', 'y'] as const).filter((k) => at[k] >= 0).sort((a, b) => at[a] - at[b])
  if (order.length < 3) return { order: ['y', 'm', 'd'], pattern: 'yyyy-mm-dd', named: false }
  return { order, pattern: shown.replace('2001', 'yyyy').replace('11', 'mm').replace('22', 'dd'), named: false }
}

const WORD = /\p{L}[\p{L}\p{M}]*/gu
type NameLength = 'long' | 'short'
const nameLists = new Map<string, string[]>()

/** The names of the months as they stand in a date ("1 марта"), without the full stop of a short one. */
function monthNames(month: NameLength, locale?: string): string[] {
  const key = `${month} ${locale}`
  const known = nameLists.get(key)
  if (known) return known
  const say = (options: Intl.DateTimeFormatOptions) =>
    Array.from({ length: 12 }, (_, i) =>
      dateFormat(locale, { calendar: 'gregory', timeZone: 'UTC', ...options }).formatToParts(Date.UTC(2001, i, 1)),
    )
  const text = (parts: Intl.DateTimeFormatPart[]) => parts.map((p) => p.value).join('')
  const dates = say({ day: 'numeric', month })
  // The longest word of the date: "1 de marzo", "1. März".
  const words = dates.map((d) => (text(d).match(WORD) ?? []).reduce((x, y) => (y.length > x.length ? y : x), ''))
  // Not enough where a name is more than a word ("ม.ค.", "арван нэгдүгээр сар"): there it is what the platform calls
  // the month. A language that counts its months may have a number there: then the month by itself ("3月").
  const alone = say({ month })
  const names =
    new Set(words).size === 12
      ? words
      : dates.map((d, i) => {
          const name = (d.find((p) => p.type === 'month') as Intl.DateTimeFormatPart).value
          return /\p{L}/u.test(name) ? name : text(alone[i] as Intl.DateTimeFormatPart[])
        })
  nameLists.set(key, names)
  return names
}
const monthName = (m: number, month: NameLength, locale?: string) => monthNames(month, locale)[m - 1] as string

/** An ISO day as the field shows it; what is no such day as it is. */
export function writeDay(iso: string, { locale, format }: DayFormat): string {
  const own = pieces(format)
  const p = dayParts(iso)
  if (!p) return iso
  if (!own) return formatDay(iso, locale)
  return own
    .map((s) => {
      if (typeof s === 'string') return s
      if (s.key === 'm' && s.len > 2) return monthName(p.m, s.len > 3 ? 'long' : 'short', locale)
      const n = s.key === 'y' && s.len === 2 ? p.y % 100 : p[s.key]
      return numberFormat(locale, { minimumIntegerDigits: s.len, useGrouping: false }).format(n)
    })
    .join('')
}

/** In small letters, "ก.พ." without its full stops, and a space for whatever else is no letter or digit, and between a
 * letter and a digit ("05Mar2026"). */
const plainWords = (text: string, locale?: string) =>
  text
    .toLocaleLowerCase(locale)
    .replace(/([\p{L}\p{M}])\.(?=\p{L})/gu, '$1')
    .replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ')
    .replace(/(\p{N})(?=\p{L})|([\p{L}\p{M}])(?=\p{N})/gu, '$& ')
    .trim()

/** The month a text names: in full, or by the first letters of the name ("mar", "Sept"; three at least). `null` when it
 * names none, or could be several. */
function takeMonth(typed: string, locale?: string): number | null {
  const text = plainWords(typed, locale)
  const names = (['long', 'short'] as const).flatMap((w) =>
    monthNames(w, locale).map((name, i) => ({ name: plainWords(name, locale), m: i + 1 })),
  )
  // The longest: "арван нэгдүгээр сар" has the name of another month in it.
  const full = names
    .filter(({ name }) => ` ${text} `.includes(` ${name} `))
    .sort((a, b) => b.name.length - a.name.length)[0]
  if (full) return full.m
  for (const [word] of text.matchAll(WORD)) {
    const named = new Set(names.filter(({ name }) => word.length > 2 && name.startsWith(word)).map(({ m }) => m))
    if (named.size === 1) return [...named][0] as number
  }
  return null
}

/** Digits typed in one go, cut into the parts of a date: "01032026", "010326", and an ISO date without its hyphens. */
function cut(digits: string, order: Key[]): { order: Key[]; nums: string[] }[] {
  const year = digits.length - 4
  if (year !== 4 && year !== 2) return []
  const by = (keys: Key[], y: number) => {
    let at = 0
    const nums = keys.map((k) => digits.slice(at, (at += k === 'y' ? y : 2)))
    return { order: keys, nums }
  }
  return year === 4 ? [by(order, 4), by(['y', 'm', 'd'], 4)] : [by(order, 2)]
}

function dayOf(order: Key[], nums: string[], month = 0): string | null {
  const p: DayParts = { y: 0, m: month, d: 0 }
  for (const [i, k] of order.entries()) {
    const n = nums[i] as string
    // Three digits: neither a short year nor a full one yet, but a year half typed.
    if (k === 'y' && n.length === 3) return null
    p[k] = Number(n)
    if (k === 'y' && n.length <= 2) {
      const now = new Date().getFullYear()
      const century = Math.floor(now / 100) * 100
      p.y += p.y + century > now + 20 ? century - 100 : century
    }
  }
  return isoDay(p)
}

/**
 * The ISO day of a typed date: its three numbers in the order of the pattern or the locale, whatever is between them or
 * nothing at all ("01032026"), a month by its name ("1 March 2026"), or an ISO date, but where dates are written
 * `yyyy-dd-mm`. A two-digit year is the nearest one, at most 20 years ahead. `null` when it is no date.
 */
export function parseDay(typed: string, format: DayFormat = {}): string | null {
  const { locale } = format
  const text = latinDigits(typed, locale)
  const { order } = dayOrder(format)
  const nums = text.match(/\d+/g) ?? []
  // The year first where that isn't the order: an ISO date.
  if (nums.length === 3) return dayOf(nums[0]?.length === 4 && order[0] !== 'y' ? ['y', 'm', 'd'] : order, nums)
  if (nums.length === 1 && !/\p{L}/u.test(text)) {
    for (const way of cut(nums[0] as string, order)) {
      const day = dayOf(way.order, way.nums)
      if (day) return day
    }
    return null
  }
  const month = nums.length === 2 ? takeMonth(text, locale) : null
  if (month === null) return null
  const two = nums[0]?.length === 4 ? (['y', 'd'] as Key[]) : order.filter((k) => k !== 'm')
  return dayOf(two, nums, month)
}

/**
 * The text of a date field as it is typed, digit by digit: once a part has all its digits, the next one brings what
 * stands between them, so that a keypad with digits alone is enough. Only for a digit added at the end: what is
 * deleted, pasted or changed in the middle stays as it is.
 */
export function typeDay(text: string, before: string, format: DayFormat): string {
  const { pattern } = dayOrder(format)
  // Words in a pattern say nothing of what is to be typed.
  if (/^[^dmy]|[a-ce-ln-xz]|mmm/i.test(pattern)) return text
  if (!text.startsWith(before) || !/^\p{Nd}$/u.test(text.slice(before.length))) return text
  const nums = text.match(/\p{Nd}+/gu) as RegExpMatchArray
  const parts = pattern.match(/[dmy]+/g) as RegExpMatchArray
  const [at, last] = [nums.length - 1, nums.at(-1) as string]
  // The last part takes what is typed; the others are done with at their length.
  if (at + 1 >= parts.length || last.length <= Math.max(2, (parts[at] as string).length)) return text
  return `${text.slice(0, -1)}${pattern.match(/[^dmy]+/g)?.[at] as string}${text.slice(-1)}`
}

/**
 * A typed date as a field reads it: its `value`, the day; `'format'` when the text is no date, `'range'` when the day
 * can't be picked.
 */
export function readDay(
  text: string,
  { locale, format, ...limits }: DayLimits & DayFormat,
): { value: string } | { problem: 'format' | 'range' } {
  const day = parseDay(text, { locale, format })
  if (day === null) return { problem: 'format' }
  return dayOff(day, limits) ? { problem: 'range' } : { value: day }
}
