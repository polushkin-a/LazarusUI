// A range of days: its first and its last one.
import { addDays, addMonths, type DayLimits, dayOff, dayParts } from './calendar'
import { type DayFormat, readDay } from './datetext'

/** The first and the last day, as `YYYY-MM-DD`; `''` for an end there is none of. */
export type DayRange = [from: string, to: string]
export const NO_DAYS: DayRange = ['', '']

export interface RangeRules extends DayLimits {
  /** A range may pass over days that can't be picked, as over weekends. Default: it can't. */
  acrossDisabled?: boolean
}

/** Two days, the earlier one first. */
export const inOrder = (a: string, b: string): DayRange => (a <= b ? [a, b] : [b, a])

/** The range as a calendar can show it: its ends in order, and none that is no day. */
export function daysOf([from, to]: DayRange): DayRange {
  const [a, b] = [dayParts(from) ? from : '', dayParts(to) ? to : '']
  return a && b ? inOrder(a, b) : [a, b]
}

const pad = (n: number) => String(n).padStart(2, '0')
/** Whether `test` holds for a day between two others, a month at a time: a typed range may be thousands of years long,
 * and `addDays` for each of its days would take a second or two. */
function daysBetween(from: string, to: string, test: (day: string) => boolean): boolean {
  // The month of the last day ends it, and not a later one: after 9999 the text no longer sorts as the date does.
  for (let first = `${from.slice(0, 7)}-01`; ; first = addMonths(first, 1)) {
    const month = first.slice(0, 8)
    const last = dayParts(addDays(addMonths(first, 1), -1))?.d as number
    for (let d = 1; d <= last; d++) {
      const day = month + pad(d)
      if (day > from && day < to && test(day)) return true
    }
    if (month === to.slice(0, 8)) return false
  }
}

/** Whether a day between two others, in either order, keeps a range from going from one to the other. */
export function isBlocked(a: string, b: string, { isDayDisabled, acrossDisabled }: RangeRules): boolean {
  if (!isDayDisabled || acrossDisabled || !dayParts(a) || !dayParts(b)) return false
  const [from, to] = inOrder(a, b)
  return daysBetween(from, to, isDayDisabled)
}

/** What is wrong with an end of a typed range: no date, one that can't be picked, one on the wrong side of the other,
 * or one with a day in between that can't be picked. */
export type RangeProblem = 'format' | 'range' | 'order' | 'blocked'

/** What the limits, which may be others by now, have against a day that is given. */
const givenDay = (day: string, limits: DayLimits): { value: string } | { problem: 'format' | 'range' } => {
  if (!day) return { value: '' }
  if (!dayParts(day)) return { problem: 'format' }
  return dayOff(day, limits) ? { problem: 'range' } : { value: day }
}

/** What the rules, which may be others by now, have against a range that was picked under them. */
export function rangeProblems([from, to]: DayRange, rules: RangeRules): [RangeProblem?, RangeProblem?] {
  const off = (day: string) => (dayParts(day) && dayOff(day, rules) ? 'range' : undefined)
  const ends: [RangeProblem?, RangeProblem?] = [off(from), off(to)]
  return ends[0] || ends[1] || !isBlocked(from, to, rules) ? ends : [undefined, 'blocked']
}

/**
 * The range of two typed ends: `null` for an end that was not typed, which stays as it was as long as it can be picked:
 * the limits may be others by now. An end that can't be used is `''`, with what is wrong with it; when the two don't go
 * together, that is end `last`, the one just typed.
 */
export function readRange(
  drafts: readonly [string | null, string | null],
  was: DayRange,
  last: 0 | 1,
  { acrossDisabled, ...limits }: RangeRules & DayFormat,
): { value: DayRange; problems: [RangeProblem?, RangeProblem?] } {
  const value: DayRange = ['', '']
  const problems: [RangeProblem?, RangeProblem?] = [undefined, undefined]
  for (const i of [0, 1] as const) {
    const text = drafts[i]
    const r = text === null ? givenDay(was[i], limits) : text.trim() === '' ? { value: '' } : readDay(text, limits)
    value[i] = 'value' in r ? r.value : ''
    if ('problem' in r) problems[i] = r.problem
  }
  const [from, to] = value
  if (from && to) {
    if (from > to) problems[last] = 'order'
    else if (isBlocked(from, to, { ...limits, acrossDisabled })) problems[last] = 'blocked'
    if (problems[last]) value[last] = ''
  }
  return { value, problems }
}
