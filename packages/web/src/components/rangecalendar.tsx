'use client'
// RangeCalendar: a month of days to pick the first and the last one of a range from. DateRangePicker shows it from a
// field. The first press picks one end, the second the other, in any order; until then the range goes to the day the
// pointer or the keys are on. Esc forgets the first end. A range doesn't pass over a day that can't be picked, unless
// `acrossDisabled`: a pick past it begins a new one. Keys and tokens: Calendar's.
// Parts: Calendar's · td[data-within][data-from][data-to]. Token: --vsl-calendar-range (the band, --vsl-pc).
import { useLabels, useLocale, useRangeCalendar } from '@unspoken/vessel-ui-core/react'
import type { DayRange, LabelsOf } from '@unspoken/vessel-ui-core'
import { type CalendarCommonProps, CalendarView } from './calendarview'

export interface RangeCalendarProps extends Omit<CalendarCommonProps, 'labels'> {
  /** The first and the last day as `YYYY-MM-DD`, `['', '']` for none (controlled). Leave out for an uncontrolled
   * calendar. */
  value?: DayRange
  defaultValue?: DayRange
  /** Fires with both ends, the earlier one first, once the second is picked. */
  onChange?: (range: DayRange) => void
  /** A range may pass over days that can't be picked, as over weekends. Default: it can't. */
  acrossDisabled?: boolean
  /** Accessible names of the arrows and of the ends, and what is said once the first one is picked. */
  labels?: LabelsOf<'calendar'> & LabelsOf<'rangeCalendar'>
}

export function RangeCalendar({
  value,
  defaultValue,
  onChange,
  min,
  max,
  isDayDisabled,
  acrossDisabled,
  locale: ownLocale,
  weekStart,
  labels: own,
  ...props
}: RangeCalendarProps) {
  const labels = useLabels('calendar', own)
  const words = useLabels('rangeCalendar', own)
  const locale = useLocale(ownLocale)
  const cal = useRangeCalendar({
    ...{ value, defaultValue, onChange, min, max, isDayDisabled, acrossDisabled, locale, weekStart },
  })
  const mark = (day: string) => {
    const { from, to, within } = cal.part(day)
    const note = [from && words.from, to && !cal.started && words.to].filter(Boolean).join(', ')
    return { selected: from || to, within, from, to, note }
  }
  return (
    <CalendarView
      {...props}
      {...{ cal, locale, labels, mark, pick: cal.pick, hover: cal.hover }}
      onKeyDown={(e) => {
        props.onKeyDown?.(e)
        // Before the popover it may stand in takes it.
        if (e.key === 'Escape' && !e.defaultPrevented && cal.drop()) e.preventDefault()
      }}
    >
      <span className="vsl-visually-hidden" role="status">
        {cal.started && words.pickEnd}
      </span>
    </CalendarView>
  )
}
