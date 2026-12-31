// A time of day as a string ("14:30"): no day and no time zone in it, and it sorts as text. Read and written the
// locale's way: with 24 hours, or with 12 and a word for the half of the day.
import { dateFormat } from './intl'
import { latinDigits } from './number'

const DAY = 24 * 60
const pad = (n: number) => String(n).padStart(2, '0')

/** The minutes since midnight of a time ("14:30", or with seconds and a zone, which are passed over); `null` when it is none. */
export function minutesOf(time: string | undefined): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?(?:Z|[+-]\d\d(?::?\d\d)?)?)?$/.exec(time ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
/** The time so many minutes after midnight; past the end of the day it goes on with the next one. */
export const clock = (minutes: number): string => `${pad(Math.floor(minutes / 60) % 24)}:${pad(minutes % 60)}`
/** The present time, by the clock of the device. */
export const nowTime = (now = new Date()): string => clock(now.getHours() * 60 + now.getMinutes())

/** How a time is written. */
export interface TimeFormat {
  locale?: string
  /** 12 hours with AM and PM, or 24. Default: the locale's way. */
  hour12?: boolean
}

/** A time as a field shows it; what is no time as it is. */
export function writeTime(time: string, { locale, hour12 }: TimeFormat): string {
  const at = minutesOf(time)
  if (at === null) return time
  const write = (options: Intl.DateTimeFormatOptions) =>
    dateFormat(locale, { ...options, timeZone: 'UTC' }).format(new Date(at * 60_000))
  const cycle = hour12 === undefined ? {} : { hourCycle: hour12 ? ('h12' as const) : ('h23' as const) }
  // The locale's own short form knows whether it is 09:30 or 9:30. One with words may have many of them for the parts
  // of a day ("at noon", in Taiwan), which can't be read back.
  const short = write({ timeStyle: 'short', ...cycle })
  const text = /\p{L}/u.test(short) ? write({ hour: 'numeric', minute: '2-digit', ...cycle }) : short
  // Some engines set the half of the day apart with a thin space, others with a plain one: a page from a server has to
  // read the same in the browser.
  return text.replace(/[\u00a0\u202f]/g, ' ')
}

/** How a time is typed, for a placeholder (`hh:mm`, `hh:mm AM`), and whether there are words in it. */
export function timePattern(format: TimeFormat): { pattern: string; named: boolean } {
  const shown = latinDigits(writeTime('10:33', format), format.locale)
  return { pattern: shown.replace('10', 'hh').replace('33', 'mm'), named: words(shown) !== '' }
}

/** The letters of a time, without its numbers and marks. */
const words = (text: string, locale?: string) =>
  latinDigits(text, locale)
    .toLowerCase()
    .replace(/[\d\s.:,\u061c\u200e\u200f]/g, '')

/**
 * The time of a typed text: hours and minutes with anything between them or nothing at all ("14:30", "1430", "9.5" is
 * 9:05), or hours alone, with AM or PM in English or in the words of the locale ("2 pm", "230p", "오후 2:30"). Other
 * words don't matter. `null` when it is no time.
 */
export function parseTime(typed: string, { locale }: TimeFormat = {}): string | null {
  const text = latinDigits(typed, locale)
  let nums = text.match(/\d+/g) ?? []
  // In one go: the last two digits are the minutes.
  if (nums.length === 1 && /^\d{3,4}$/.test(nums[0] as string))
    nums = [(nums[0] as string).slice(0, -2), (nums[0] as string).slice(-2)]
  if (nums.length < 1 || nums.length > 3 || nums.some((n) => n.length > 2)) return null
  const [h, m] = [Number(nums[0]), Number(nums[1] ?? 0)]
  if (h > 23 || m > 59 || Number(nums[2]) > 59) return null
  // A second colon starts a seconds field. Do not silently drop an empty or malformed one.
  if (/\d\s*:\s*\d{1,2}\s*:(?!\s*\d)/.test(text)) return null
  const at = (hour: number) => clock(hour * 60 + m)
  const word = words(text)
  if (word === '' || h === 0 || h > 12) return at(h)
  const says = (hour: number) =>
    (hour < 12 ? 'am' : 'pm').startsWith(word) ||
    words(writeTime(at(hour), { locale, hour12: true }), locale).startsWith(word)
  // 12 AM is the start of the day.
  const [am, pm] = [h % 12, (h % 12) + 12]
  // A word that fits both ("9 h 30") says nothing.
  return says(am) === says(pm) ? at(h) : at(says(am) ? am : pm)
}

export interface TimeLimits {
  /** First and last time that can be picked. A `max` before the `min` is on the next day: from `22:00` to `06:00`. */
  min?: string
  max?: string
  /** Times that can't be picked: those already taken. */
  isTimeDisabled?: (time: string) => boolean
}
/** Whether a time can't be picked. */
export function timeOff(time: string, { min, max, isTimeDisabled }: TimeLimits): boolean {
  const [at, first, last] = [minutesOf(time) as number, minutesOf(min) ?? 0, minutesOf(max) ?? DAY]
  const out = first <= last ? at < first || at > last : at < first && at > last
  return out || !!isTimeDisabled?.(time)
}

/** A typed time as a field reads it; `'format'` when the text is no time, `'range'` when it can't be picked. */
export function readTime(
  text: string,
  { locale, hour12, ...limits }: TimeLimits & TimeFormat,
): { value: string } | { problem: 'format' | 'range' } {
  const time = parseTime(text, { locale, hour12 })
  if (time === null) return { problem: 'format' }
  return timeOff(time, limits) ? { problem: 'range' } : { value: time }
}

/** The times of a list, `step` minutes apart, from `min` to `max` or over the whole day. */
export function timesOf({ min, max, step }: Pick<TimeLimits, 'min' | 'max'> & { step: number }): string[] {
  const first = minutesOf(min) ?? 0
  const last = minutesOf(max) ?? DAY - 1
  const span = last < first ? last + DAY - first : last - first
  const by = Math.max(1, Math.round(step) || 0)
  return Array.from({ length: Math.floor(span / by) + 1 }, (_, i) => clock(first + i * by))
}

/** Where a list of times opens: at `time`, else at the next one that can be picked, round the clock. */
export function nearestTime(times: string[], time: string, off: (time: string) => boolean): string | undefined {
  const from = minutesOf(time) ?? 0
  const wait = (t: string) => ((minutesOf(t) as number) - from + DAY) % DAY
  return times.filter((t) => !off(t)).reduce<string | undefined>((a, b) => (a && wait(a) <= wait(b) ? a : b), undefined)
}
