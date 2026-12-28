// A date as people type and read it: the locale's way, or by a pattern of the app's own ("dd.MM.yyyy", "d MMM yyyy").
import { type DayLimits, type DayParts, dayOff, dayParts, formatDay, isoDay } from './calendar'
import { numberFormat } from './intl'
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

/** The name of a month as it stands in a date ("1 марта"), without the full stop of a short one. */
function monthName(m: number, month: 'long' | 'short', locale?: string): string {
  const say = (n: number, options: Intl.DateTimeFormatOptions) =>
    formatDay(isoDay({ y: 2001, m: n, d: 1 }) as string, locale, options)
  // The longest word of the date: "1 de marzo", "1. März".
  const word = (n: number) =>
    [...say(n, { day: 'numeric', month }).matchAll(/\p{L}[\p{L}\p{M}]*/gu)]
      .map((w) => w[0])
      .reduce((x, y) => (y.length > x.length ? y : x), '')
  const name = word(m)
  // A language that counts its months has the same word in each ("3月", "tháng 3"), or none: the month by itself.
  return name && name !== word((m % 12) + 1) ? name : say(m, { month })
}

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

/** The month a word names, by its first letters ("mar", "Sept"; three at least, or the whole of a short one, "三月"),
 * or null. */
function takeMonth(text: string, locale?: string): number | null {
  for (const [word] of text.matchAll(/\p{L}[\p{L}\p{M}]+/gu)) {
    const typed = word.toLocaleLowerCase(locale)
    const named = Array.from({ length: 12 }, (_, i) => i + 1).filter((m) =>
      (['long', 'short'] as const).some((w) => {
        const name = monthName(m, w, locale).toLocaleLowerCase(locale)
        return typed.length > 2 ? name.startsWith(typed) : name === typed
      }),
    )
    if (named.length === 1) return named[0] as number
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
 * nothing at all ("01032026"), a month by its name ("1 March 2026"), or an ISO date. A two-digit year is the nearest
 * one, at most 20 years ahead. `null` when it is no date.
 */
export function parseDay(typed: string, format: DayFormat = {}): string | null {
  const { locale } = format
  const text = latinDigits(typed, locale)
  const { order } = dayOrder(format)
  const nums = text.match(/\d+/g) ?? []
  if (nums.length === 3) return dayOf(nums[0]?.length === 4 ? ['y', 'm', 'd'] : order, nums)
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
