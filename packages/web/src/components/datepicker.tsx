'use client'
// DatePicker: a date typed into a field the way the locale writes it, or picked from a Calendar that opens at its end.
// The value is an ISO day ("2026-03-01"), whatever is shown. Typing is read on Enter or when focus leaves the field; ↓
// in the field opens the calendar. A text that is no date, or one that can't be picked, stays there with a message, and
// the value is empty until it is put right.
// Parts: TextField's, under .vsl-field.vsl-date-picker · Popover's and Calendar's. Tokens: see ./field, ./popover and
// ./calendar.
import { useLabels, useLocale, useOpen, useDateField } from '@vessel-ui/core/react'
import type { LabelsOf } from '@vessel-ui/core'
import type { DayLimits } from '@vessel-ui/core'
import { dayOrder } from '@vessel-ui/core/internal'
import { composing } from '../a11y'
import { FormValue } from '../form'
import { cx } from '../system'
import { IconButton } from './buttons'
import { Calendar, type CalendarProps } from './calendar'
import { Popover } from './popover'
import { TextField, type TextFieldProps } from './textfield'
import './datepicker.css'

export interface DatePickerProps
  extends Omit<TextFieldProps, 'onChange' | 'maxLength' | 'type' | 'suffix' | 'endAdornment'>,
    DayLimits,
    Pick<CalendarProps, 'locale' | 'weekStart'> {
  /** The day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the day as `YYYY-MM-DD`, or `''` when the field is emptied or holds no usable date. */
  onChange?: (day: string) => void
  /** Whether the calendar is open (controlled); leave out and the field keeps it itself. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** `open` names the button, `format` is said of a text that is no date, `range` of a date that can't be picked; the
   * rest are the calendar's. */
  labels?: LabelsOf<'datePicker'> & LabelsOf<'calendar'>
}

export function DatePicker({
  value: valueProp,
  defaultValue = '',
  onChange,
  min,
  max,
  isDayDisabled,
  locale: ownLocale,
  weekStart,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placeholder,
  disabled,
  readOnly = false,
  name,
  error,
  inputProps,
  className,
  ...field
}: DatePickerProps) {
  const labels = useLabels('datePicker', own)
  const locale = useLocale(ownLocale)
  const day = useDateField({ value: valueProp, defaultValue, onChange, locale, min, max, isDayDisabled })
  const problem = day.problem && (day.problem === 'format' ? labels.format : labels.range)
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange)
  const locked = disabled || readOnly || inputProps?.readOnly
  return (
    <TextField
      {...field}
      className={cx('vsl-date-picker', className)}
      disabled={disabled}
      readOnly={readOnly || inputProps?.readOnly}
      error={error ?? problem}
      placeholder={placeholder ?? labels.pattern(dayOrder(locale).pattern)}
      value={day.text}
      onChange={day.type}
      inputProps={{
        inputMode: 'numeric',
        autoComplete: 'off',
        ...inputProps,
        onKeyDown: (e) => {
          inputProps?.onKeyDown?.(e)
          if (e.defaultPrevented || composing(e) || locked) return
          if (e.key === 'Enter') day.read()
          else if (e.key === 'ArrowDown') {
            e.preventDefault()
            day.read()
            setOpen(true)
          }
        },
        onBlur: (e) => {
          inputProps?.onBlur?.(e)
          day.read()
        },
      }}
      endAdornment={
        <>
          <Popover
            open={open && !locked}
            onOpenChange={setOpen}
            align="end"
            offset={12}
            aria-label={labels.open}
            className="vsl-date-picker__popover"
            trigger={<IconButton icon="calendar_month" size={34} title={labels.open} disabled={locked} />}
          >
            {(close) => (
              <Calendar
                value={day.value}
                onChange={(picked) => {
                  day.put(picked)
                  close()
                }}
                {...{ min, max, isDayDisabled, locale, weekStart, labels: own }}
              />
            )}
          </Popover>
          <FormValue name={name} value={day.value || undefined} disabled={disabled} onReset={day.reset} />
        </>
      }
    />
  )
}
