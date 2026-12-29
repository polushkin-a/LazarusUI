import { useState, useSyncExternalStore } from 'react'
import { addMonths, type DayLimits, dayOff, dayParts, monthWeeks, today, utcToday, weekStartOf } from '../calendar'
import { type DayRange, daysOf, inOrder, isBlocked, NO_DAYS, type RangeRules } from '../dayrange'
import { useControlled } from './controlled'

const never = () => () => {}

interface MonthOptions extends DayLimits {
  locale?: string
  weekStart?: number
}

/** The month a calendar shows: that of the first of the chosen days `ends`, until it goes to another. */
function useMonth(
  ends: string[],
  { min: first, max: last, isDayDisabled, locale, weekStart = weekStartOf(locale) }: MonthOptions,
) {
  const value = ends.find(Boolean) ?? ''
  // An empty limit (a cleared date field's) is none, as for `dayOff`.
  const min = first || '0001-01-01'
  const max = last || '9999-12-31'
  // A server's day may be another than the browser's: there, and for the browser's first render, no day is today.
  const now = useSyncExternalStore(never, today, () => '')
  const within = (day: string) => (day < min ? min : day > max ? max : day)
  // The day gone to; before that it is the value's, or today's.
  const [gone, setOn] = useState<string>()
  const on = gone ?? within(value || now || utcToday())
  // A value set from outside brings its month into view; the day just picked is there already.
  const [seen, setSeen] = useState(ends)
  if (ends.join() !== seen.join()) {
    setSeen(ends)
    if (!ends.includes(on)) setOn(value ? within(value) : (gone ?? within(seen.find(Boolean) as string)))
  }
  const off = (day: string) => dayOff(day, { min, max, isDayDisabled })
  return {
    /** Today; '' while the page is a server's. */
    now,
    weekStart,
    /** A day of the month shown; on the web the one the keys are on. */
    on,
    /** Its month, `2026-03`. */
    month: on.slice(0, 7),
    weeks: monthWeeks(on, weekStart),
    off,
    /** Goes to a day, or as near to it as the limits let; the day it went to. */
    goTo: (day: string) => {
      const to = within(day)
      setOn(to)
      return to
    },
    /** Whether there is somewhere to go `n` months back or on. A calendar left outside of new limits can return. */
    hasMonth: (n: number) => {
      const to = addMonths(on, n).slice(0, 7)
      return n < 0 ? to >= min.slice(0, 7) : to <= max.slice(0, 7)
    },
  }
}

/** The month on show, whatever is chosen in it: what the drawing of a calendar works with. */
export type Month = ReturnType<typeof useMonth>

/** What a Calendar keeps: the chosen day and the month it shows. */
export function useCalendar({
  value: valueProp,
  defaultValue = '',
  onChange,
  ...options
}: MonthOptions & {
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
}) {
  const [given, setValue] = useControlled(valueProp, defaultValue, onChange)
  // What is no day (a date with its time) is none: there is no month to show for it.
  const value = dayParts(given) ? given : ''
  const month = useMonth([value], options)
  return {
    ...month,
    value,
    pick: (day: string) => {
      if (month.off(day)) return
      month.goTo(day)
      setValue(day)
    },
  }
}

/** What a RangeCalendar keeps: the chosen range, the first end of a new one, and the month it shows. */
export function useRangeCalendar({
  value: valueProp,
  defaultValue = NO_DAYS,
  onChange,
  acrossDisabled,
  ...options
}: MonthOptions &
  RangeRules & {
    value?: DayRange
    defaultValue?: DayRange
    onChange?: (range: DayRange) => void
  }) {
  const [given, setValue] = useControlled(valueProp, defaultValue, onChange)
  const value = daysOf(given)
  const month = useMonth(value, options)
  // The end picked first, and the day the pointer or the keys are on since.
  const [begun, setBegun] = useState('')
  const [over, setOver] = useState('')
  // A range set from outside takes the place of the one being picked.
  const key = value.join()
  const [seen, setSeen] = useState(key)
  if (key !== seen) {
    setSeen(key)
    setBegun('')
    setOver('')
  }
  // New limits may leave out the end picked first: then nothing is begun, whatever the limits are later.
  if (begun && month.off(begun)) {
    setBegun('')
    setOver('')
  }
  // With one end given (typed into a field), a pick is the other one, while it can be picked itself.
  const first = begun || (value.every(Boolean) ? '' : value.find(Boolean)) || ''
  const start = first && !month.off(first) ? first : ''
  const reaches = (day: string) =>
    !month.off(day) && !isBlocked(start, day, { isDayDisabled: options.isDayDisabled, acrossDisabled })
  const shown = start ? inOrder(start, over && reaches(over) ? over : start) : value
  return {
    ...month,
    value,
    /** Whether the next pick is the other end. */
    started: !!start,
    /** What a day is in the range on show, which until its second end is picked goes to the day the pointer is on. */
    part: (day: string) => ({
      from: day === shown[0],
      to: day === shown[1],
      within: !!shown[0] && day >= shown[0] && day <= shown[1],
    }),
    /** The pointer or the keys are on a day; '' when they left. */
    hover: (day: string) => {
      if (start) setOver(day)
    },
    /** Forgets the end picked first; `false` when there is none. */
    drop: () => {
      setBegun('')
      return begun !== ''
    },
    pick: (day: string) => {
      if (month.off(day)) return
      month.goTo(day)
      setOver(day)
      // One that the range can't get to begins another.
      if (!start || !reaches(day)) return setBegun(day)
      setBegun('')
      setValue(inOrder(start, day))
    },
  }
}
