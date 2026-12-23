// Dates for the calendar and the date fields, as ISO strings ("2026-03-01"): a day has no time and no time zone, sorts
// and compares as text, and is what a form or an API wants. The calendar is the Gregorian one.
import { latinDigits } from './number'

export interface DayParts {
  y: number
  /** 1–12. */
  m: number
  d: number
}

const pad = (n: number, len = 2) => String(n).padStart(len, '0')
/** Days since 1970-01-01, in UTC so that no clock change ever shortens a day. */
const toUtc = ({ y, m, d }: DayParts) => {
  const t = new Date(0)
  // `Date.UTC(26, …)` is 1926: set the year as it is.
  t.setUTCFullYear(y, m - 1, d)
  return t
}
const fromUtc = (t: Date) => `${pad(t.getUTCFullYear(), 4)}-${pad(t.getUTCMonth() + 1)}-${pad(t.getUTCDate())}`

/** The parts of an ISO day; `null` when it is not one ("2026-02-30"). */
export function dayParts(iso: string): DayParts | null {
  const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(iso)
  if (!m) return null
  const p = { y: Number(m[1]), m: Number(m[2]), d: Number(m[3]) }
  return fromUtc(toUtc(p)) === iso ? p : null
}
const partsOf = (iso: string): DayParts => dayParts(iso) ?? { y: 1970, m: 1, d: 1 }

/** The ISO day of the parts, or `null` when there is no such day. */
export function isoDay(p: DayParts): string | null {
  const iso = `${pad(p.y, 4)}-${pad(p.m)}-${pad(p.d)}`
  return dayParts(iso) ? iso : null
}

/** Today, by the clock of the device. */
export function today(now = new Date()): string {
  return `${pad(now.getFullYear(), 4)}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** A day `n` days later (earlier when negative). */
export function addDays(iso: string, n: number): string {
  const p = partsOf(iso)
  return fromUtc(toUtc({ ...p, d: p.d + n }))
}

/** The same day `n` months later; in a shorter month its last day (31 Jan + 1 → 28 Feb). */
export function addMonths(iso: string, n: number): string {
  const p = partsOf(iso)
  const last = toUtc({ y: p.y, m: p.m + n + 1, d: 0 })
  const d = Math.min(p.d, last.getUTCDate())
  return fromUtc(toUtc({ y: last.getUTCFullYear(), m: last.getUTCMonth() + 1, d }))
}

/** 0 (Sunday) – 6. */
export const weekday = (iso: string): number => toUtc(partsOf(iso)).getUTCDay()

/** The first day of the week `iso` is in, for weeks that start on `weekStart` (0 = Sunday). */
export const startOfWeek = (iso: string, weekStart: number): string =>
  addDays(iso, -((weekday(iso) - weekStart + 7) % 7))

/** The weeks that cover the month `iso` is in, each of 7 days; the days of the months around fill the ends. */
export function monthWeeks(iso: string, weekStart: number): string[][] {
  const month = iso.slice(0, 7)
  const weeks: string[][] = []
  for (let day = startOfWeek(`${month}-01`, weekStart); ; day = addDays(day, 7)) {
    if (weeks.length && day.slice(0, 7) !== month) return weeks
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(day, i)))
  }
}

/** Where weeks start for a locale (0 = Sunday): what the platform knows (`Intl.Locale`), or else by region. */
export function weekStartOf(locale?: string): number {
  const tag = locale ?? new Intl.DateTimeFormat().resolvedOptions().locale
  try {
    const l = new Intl.Locale(tag) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number }
      weekInfo?: { firstDay: number }
    }
    const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay
    if (first) return first % 7
    return byRegion(l.region ?? l.maximize().region)
  } catch {
    // No `Intl.Locale` (Hermes): the region as it is written in the tag.
    return byRegion(/-([A-Z]{2})(?![A-Za-z])/.exec(tag)?.[1])
  }
}
const byRegion = (region = '') => (SUNDAY.has(region) ? 0 : SATURDAY.has(region) ? 6 : 1)
const SUNDAY = new Set(
  'AG AS AU BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(
    ' ',
  ),
)
const SATURDAY = new Set('AE AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '))

/** An ISO day in words: `Intl.DateTimeFormat` options, always in the Gregorian calendar. */
export function formatDay(iso: string, locale?: string, options: Intl.DateTimeFormatOptions = NUMERIC): string {
  return new Intl.DateTimeFormat(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' }).format(
    toUtc(partsOf(iso)),
  )
}
/** The number of the day in the month, in the locale's digits. */
export const dayNumber = (iso: string, locale?: string) => new Intl.NumberFormat(locale).format(partsOf(iso).d)

const NUMERIC: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' }

/** The names over the columns of a week: short ones, or single letters where the short ones are long (Arabic). */
export function weekdayNames(week: string[], locale?: string): string[] {
  const names = (weekday: 'short' | 'narrow') => week.map((day) => formatDay(day, locale, { weekday }))
  const short = names('short')
  return short.some((n) => n.length > 4) ? names('narrow') : short
}

/**
 * A typed date as a field reads it: the day; `'format'` when the text is no date, `'range'` when the day can't be
 * picked.
 */
export function readDay(
  text: string,
  { locale, min, max, isDayDisabled }: DayLimits & { locale?: string },
): { day: string } | { problem: 'format' | 'range' } {
  const day = parseDay(text, locale)
  if (day === null) return { problem: 'format' }
  return dayOff(day, { min, max, isDayDisabled }) ? { problem: 'range' } : { day }
}
export interface DayLimits {
  /** First and last day that can be picked. */
  min?: string
  max?: string
  /** Days that can't be picked: weekends, days already taken. */
  isDayDisabled?: (day: string) => boolean
}
/** Whether a day can't be picked. */
export const dayOff = (day: string, { min, max, isDayDisabled }: DayLimits): boolean =>
  (!!min && day < min) || (!!max && day > max) || !!isDayDisabled?.(day)

/** The order a locale writes a date in ("dmy", "mdy", "ymd") and what stands between the parts. */
export function dayOrder(locale?: string): { order: ('d' | 'm' | 'y')[]; pattern: string } {
  // Read off a date whose parts can't be mistaken for one another.
  const shown = latinDigits(formatDay('2001-11-22', locale), locale).replace(/[\u200e\u200f\u061c]/g, '')
  const at = { d: shown.indexOf('22'), m: shown.indexOf('11'), y: shown.indexOf('2001') }
  const order = (['d', 'm', 'y'] as const).filter((k) => at[k] >= 0).sort((a, b) => at[a] - at[b])
  if (order.length < 3) return { order: ['y', 'm', 'd'], pattern: 'yyyy-mm-dd' }
  return { order, pattern: shown.replace('2001', 'yyyy').replace('11', 'mm').replace('22', 'dd') }
}

/**
 * The ISO day of a typed date: its three numbers in the locale's order, whatever is between them, or an ISO date.
 * A two-digit year is the nearest one, at most 20 years ahead. `null` when it is no date.
 */
export function parseDay(text: string, locale?: string): string | null {
  const nums = latinDigits(text, locale).match(/\d+/g)
  if (nums?.length !== 3) return null
  const order = nums[0]?.length === 4 ? (['y', 'm', 'd'] as const) : dayOrder(locale).order
  const p: DayParts = { y: 0, m: 0, d: 0 }
  order.forEach((k, i) => {
    const n = nums[i] as string
    p[k] = Number(n)
    if (k === 'y' && n.length <= 2) {
      const now = new Date().getFullYear()
      const century = Math.floor(now / 100) * 100
      p.y += p.y + century > now + 20 ? century - 100 : century
    }
  })
  return isoDay(p)
}
