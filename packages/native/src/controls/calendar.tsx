// RN twin of web/components/calendar — Calendar.
import { useCalendar, useLabels, useLocale } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { useT } from './base'
import { type CalendarOptions, CalendarView } from './calendarview'
import type { StyleProps } from '../system'

export type { CalendarOptions } from './calendarview'

/** Calendar: a month of days to pick one from. A day is an ISO string (`2026-03-01`), with no time or time zone. */
export function Calendar({
  value,
  defaultValue,
  onChange,
  min,
  max,
  isDayDisabled,
  locale: ownLocale,
  weekStart,
  labels: own,
  t: tp,
  ...box
}: CalendarOptions & {
  /** The chosen day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled calendar. */
  value?: string
  defaultValue?: string
  /** Fires with the picked day, the chosen one too: a popup it stands in may close then. */
  onChange?: (day: string) => void
  /** Accessible names of the arrows, and `today`, said after the date of the present day. */
  labels?: LabelsOf<'calendar'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('calendar', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const cal = useCalendar({ value, defaultValue, onChange, min, max, isDayDisabled, locale, weekStart })
  const mark = (day: string) => ({ selected: day === cal.value })
  return <CalendarView {...box} {...{ cal, locale, labels, mark, pick: cal.pick, t }} />
}
