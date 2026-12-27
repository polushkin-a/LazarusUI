import { useState, useSyncExternalStore } from 'react'
import { addMonths, type DayLimits, dayOff, dayParts, monthWeeks, today, utcToday, weekStartOf } from '../calendar'
import { useControlled } from './controlled'

const never = () => () => {}

/** What a Calendar keeps: the chosen day and the month it shows. */
export function useCalendar({
  value: valueProp,
  defaultValue = '',
  onChange,
  min: first,
  max: last,
  isDayDisabled,
  locale,
  weekStart = weekStartOf(locale),
}: DayLimits & {
  value?: string
  defaultValue?: string
  onChange?: (day: string) => void
  locale?: string
  weekStart?: number
}) {
  const [given, setValue] = useControlled(valueProp, defaultValue, onChange)
  // What is no day (a date with its time) is none: there is no month to show for it.
  const value = dayParts(given) ? given : ''
  // An empty limit (a cleared date field's) is none, as for `dayOff`.
  const min = first || '0001-01-01'
  const max = last || '9999-12-31'
  // A server's day may be another than the browser's: there, and for the browser's first render, no day is today.
  const now = useSyncExternalStore(never, today, () => '')
  const within = (day: string) => (day < min ? min : day > max ? max : day)
  // The day gone to; before that it is the value's, or today's.
  const [gone, setOn] = useState<string>()
  const on = gone ?? within(value || now || utcToday())
  // A value set from outside brings its month into view.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    setOn(value ? within(value) : (gone ?? within(seen)))
  }
  const off = (day: string) => dayOff(day, { min, max, isDayDisabled })
  return {
    value,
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
    pick: (day: string) => {
      if (off(day)) return
      setOn(day)
      setValue(day)
    },
  }
}
