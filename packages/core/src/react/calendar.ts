import { useState } from 'react'
import { addMonths, type DayLimits, dayOff, monthWeeks, today, weekStartOf } from '../calendar'
import { useControlled } from './controlled'

/** What a Calendar keeps: the chosen day and the month it shows. */
export function useCalendar({
  value: valueProp,
  defaultValue = '',
  onChange,
  min = '0001-01-01',
  max = '9999-12-31',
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
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const now = today()
  const within = (day: string) => (day < min ? min : day > max ? max : day)
  const [on, setOn] = useState(() => within(value || now))
  // A value set from outside brings its month into view.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) setOn(within(value))
  }
  const off = (day: string) => dayOff(day, { min, max, isDayDisabled })
  return {
    value,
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
