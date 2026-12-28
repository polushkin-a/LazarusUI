'use client'
// DatePicker: a date typed into a field the way the locale (or `format`) writes it, or picked from a Calendar that opens at its end.
// The value is an ISO day ("2026-03-01"), whatever is shown. Typing is read on Enter or when focus leaves the field; ↓
// in the field opens the calendar. A text that is no date, or one that can't be picked, stays there with a message, and
// the value is empty until it is put right.
// Parts: TextField's, under .vsl-field.vsl-date-picker · Popover's and Calendar's. Tokens: see ./field, ./popover and
// ./calendar.
import { useDateField, useLabels, useLocale } from '@vessel-ui/core/react'
import type { DayLimits, LabelsOf } from '@vessel-ui/core'
import { dayOrder } from '@vessel-ui/core/internal'
import { Calendar, type CalendarProps } from './calendar'
import { PickerField, type PickerFieldProps } from './pickerfield'

export interface DatePickerProps extends PickerFieldProps, DayLimits, Pick<CalendarProps, 'locale' | 'weekStart'> {
  /** The day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** How the day is written and typed: `dd.MM.yyyy`, `yyyy-MM-dd`, `d MMM yyyy` (`MMM` `MMMM` are the month's name).
   * Default: the way of the `locale`, which is that of the VesselProvider or of the user's browser. */
  format?: string
  /** Fires with the day as `YYYY-MM-DD`, or `''` when the field is emptied or holds no usable date. */
  onChange?: (day: string) => void
  /** `open` names the button, `format` is said of a text that is no date, `range` of a date that can't be picked; the
   * rest are the calendar's. */
  labels?: LabelsOf<'datePicker'> & LabelsOf<'calendar'>
}

export function DatePicker({
  value: valueProp,
  defaultValue,
  onChange,
  min,
  max,
  isDayDisabled,
  locale: ownLocale,
  format,
  weekStart,
  labels: own,
  placeholder,
  error,
  ...field
}: DatePickerProps) {
  const labels = useLabels('datePicker', own)
  const locale = useLocale(ownLocale)
  const day = useDateField({ value: valueProp, defaultValue, onChange, locale, format, min, max, isDayDisabled })
  const { pattern, named } = dayOrder({ locale, format })
  return (
    <PickerField
      {...field}
      state={day}
      button="calendar_month"
      title={labels.open}
      named={named}
      error={error ?? (day.problem && labels[day.problem])}
      placeholder={placeholder ?? labels.pattern(pattern)}
      popup={(close) => (
        <Calendar
          value={day.value}
          onChange={(picked) => {
            day.put(picked)
            close()
          }}
          {...{ min, max, isDayDisabled, locale, weekStart, labels: own }}
        />
      )}
    />
  )
}
