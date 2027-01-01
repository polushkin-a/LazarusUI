// RN twin of web/components/rangecalendar — RangeCalendar.
import { useLabels, useLocale, useRangeCalendar } from '@unspoken/vessel-ui-core/react'
import { useEffect } from 'react'
import { AccessibilityInfo } from 'react-native'
import type { DayRange, LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { useT } from './base'
import { type CalendarOptions, CalendarView } from './calendarview'
import type { StyleProps } from '../system'

export interface RangeOptions extends CalendarOptions {
  /** A range may pass over days that can't be picked, as over weekends. Default: it can't. */
  acrossDisabled?: boolean
}

/** RangeCalendar: a month of days to pick the first and the last one of a range from, in any order. A range doesn't pass
 * over a day that can't be picked, unless `acrossDisabled`: a pick past it begins a new one. */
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
  t: tp,
  ...box
}: RangeOptions & {
  /** The first and the last day as `YYYY-MM-DD`, `['', '']` for none (controlled). Leave out for an uncontrolled
   * calendar. */
  value?: DayRange
  defaultValue?: DayRange
  /** Fires with both ends, the earlier one first, once the second is picked. */
  onChange?: (range: DayRange) => void
  /** Accessible names of the arrows and of the ends, and what is said once the first one is picked. */
  labels?: LabelsOf<'calendar'> & LabelsOf<'rangeCalendar'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('calendar', own)
  const words = useLabels('rangeCalendar', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const cal = useRangeCalendar({
    ...{ value, defaultValue, onChange, min, max, isDayDisabled, acrossDisabled, locale, weekStart },
  })
  const { started } = cal
  useEffect(() => {
    if (started) AccessibilityInfo.announceForAccessibility(words.pickEnd)
  }, [started])
  const mark = (day: string) => {
    const { from, to, within } = cal.part(day)
    const note = [from && words.from, to && !started && words.to].filter(Boolean).join(', ')
    return { selected: from || to, within, from, to, note }
  }
  return <CalendarView {...box} {...{ cal, locale, labels, mark, pick: cal.pick, t }} />
}
