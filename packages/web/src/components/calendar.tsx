'use client'
// Calendar: a month of days to pick one from. A day is an ISO string ("2026-03-01"), with no time or time zone in it.
// Names of months and days, and where the week starts, come from `locale`. DatePicker shows it from a field.
// APG date grid: one day is in the Tab order; ← → ↑ ↓ by a day and a week (← / → mirrored in RTL), Home / End to the
// ends of the week, Page keys by a month (Shift: a year), Enter or Space picks.
// Parts: .vsl-calendar · __head · __title · __grid · __weekday · __day[data-outside][data-today][data-selected].
// Tokens: --vsl-calendar-day 38 · --vsl-calendar-radius (days, 12).
import { useCalendar, useLabels, useLocale } from '@unspoken/vessel-ui-core/react'
import { type CalendarCommonProps, CalendarView } from './calendarview'

export interface CalendarProps extends CalendarCommonProps {
  /** The chosen day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled calendar. */
  value?: string
  defaultValue?: string
  /** Fires with the picked day, the chosen one too: a popup it stands in may close then. */
  onChange?: (day: string) => void
}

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
  ...props
}: CalendarProps) {
  const labels = useLabels('calendar', own)
  const locale = useLocale(ownLocale)
  const cal = useCalendar({ value, defaultValue, onChange, min, max, isDayDisabled, locale, weekStart })
  const mark = (day: string) => ({ selected: day === cal.value })
  return <CalendarView {...props} {...{ cal, locale, labels, mark, pick: cal.pick }} />
}
