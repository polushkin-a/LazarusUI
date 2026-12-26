// Dates for the calendar and the date fields, as ISO strings ("2026-03-01"): a day has no time and no time zone, sorts
// and compares as text, and is what a form or an API wants. The calendar is the Gregorian one.
import { dateFormat, numberFormat } from './intl'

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

/** Today by the clock of the world, the same on a server and in the browser it writes for. */
export const utcToday = (now = new Date()): string => fromUtc(now)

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
// By CLDR (checked against ICU's own `Intl.Locale(...).getWeekInfo()`, for the platforms that lack it). Everywhere
// else a week starts on Monday.
const byRegion = (region = '') => (SUNDAY.has(region) ? 0 : SATURDAY.has(region) ? 6 : region === 'MV' ? 5 : 1)
const SUNDAY = new Set(
  'AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN IS JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW'.split(
    ' ',
  ),
)
const SATURDAY = new Set('AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY'.split(' '))

/** An ISO day in words: `Intl.DateTimeFormat` options, always in the Gregorian calendar. */
export function formatDay(iso: string, locale?: string, options: Intl.DateTimeFormatOptions = NUMERIC): string {
  return dateFormat(locale, { ...options, calendar: 'gregory', timeZone: 'UTC' }).format(toUtc(partsOf(iso)))
}
/** The number of the day in the month, in the locale's digits. */
export const dayNumber = (iso: string, locale?: string) => numberFormat(locale).format(partsOf(iso).d)

const NUMERIC: Intl.DateTimeFormatOptions = { day: '2-digit', month: '2-digit', year: 'numeric' }

/** The names over the columns of a week: short ones, or single letters where the short ones are long (Arabic). */
export function weekdayNames(week: string[], locale?: string): string[] {
  const names = (weekday: 'short' | 'narrow') => week.map((day) => formatDay(day, locale, { weekday }))
  const short = names('short')
  return short.some((n) => n.length > 4) ? names('narrow') : short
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
