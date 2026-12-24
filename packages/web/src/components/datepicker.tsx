'use client'
// DatePicker: a date typed into a field the way the locale writes it, or picked from a Calendar that opens at its end.
// The value is an ISO day ("2026-03-01"), whatever is shown. Typing is read on Enter or when focus leaves the field; ↓
// in the field opens the calendar. A text that is no date, or one that can't be picked, stays there with a message, and
// the value is empty until it is put right.
// Parts: TextField's, under .vsl-field.vsl-date-picker · Popover's and Calendar's. Tokens: see ./field, ./popover and
// ./calendar.
import { type DayLimits, dayOrder, formatDay, readDay } from '@vessel-ui/core'
import { useState } from 'react'
import { composing } from '../a11y'
import { FormValue } from '../form'
import { cx, useControlled } from '../system'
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
  /** Texts (i18n). `format` is said of a text that is no date, `range` of a date that can't be picked. */
  labels?: CalendarProps['labels'] & { open?: string; format?: string; range?: string }
}

export function DatePicker({
  value: valueProp,
  defaultValue = '',
  onChange,
  min,
  max,
  isDayDisabled,
  locale,
  weekStart,
  labels = {},
  placeholder,
  disabled,
  name,
  error,
  inputProps,
  className,
  ...field
}: DatePickerProps) {
  const [value, setValue, reset] = useControlled(valueProp, defaultValue, onChange)
  // The text while it isn't the value written out: being typed, or no date.
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<string>()
  const [open, setOpen] = useState(false)
  // A day set from outside replaces what was typed.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) {
      setDraft(null)
      setProblem(undefined)
    }
  }
  const locked = disabled || inputProps?.readOnly
  const put = (day: string) => {
    setDraft(null)
    setProblem(undefined)
    if (day !== value) setValue(day)
  }
  const read = () => {
    if (draft === null) return
    if (draft.trim() === '') return put('')
    const r = readDay(draft, { locale, min, max, isDayDisabled })
    if ('day' in r) return put(r.day)
    setProblem(
      r.problem === 'format' ? (labels.format ?? 'Not a date') : (labels.range ?? 'This date is not available'),
    )
    if (value) setValue('')
  }
  return (
    <TextField
      {...field}
      className={cx('vsl-date-picker', className)}
      disabled={disabled}
      error={error ?? problem}
      placeholder={placeholder ?? dayOrder(locale).pattern}
      value={draft ?? (value ? formatDay(value, locale) : '')}
      onChange={(text) => {
        setDraft(text)
        setProblem(undefined)
      }}
      inputProps={{
        inputMode: 'numeric',
        autoComplete: 'off',
        ...inputProps,
        onKeyDown: (e) => {
          inputProps?.onKeyDown?.(e)
          if (e.defaultPrevented || composing(e) || locked) return
          if (e.key === 'Enter') read()
          else if (e.key === 'ArrowDown') {
            e.preventDefault()
            read()
            setOpen(true)
          }
        },
        onBlur: (e) => {
          inputProps?.onBlur?.(e)
          read()
        },
      }}
      endAdornment={
        <>
          <Popover
            open={open && !locked}
            onOpenChange={setOpen}
            align="end"
            offset={12}
            aria-label={labels.open ?? 'Choose a date'}
            className="vsl-date-picker__popover"
            trigger={
              <IconButton icon="calendar_month" size={34} title={labels.open ?? 'Choose a date'} disabled={locked} />
            }
          >
            {(close) => (
              <Calendar
                value={value}
                onChange={(day) => {
                  put(day)
                  close()
                }}
                {...{ min, max, isDayDisabled, locale, weekStart, labels }}
              />
            )}
          </Popover>
          <FormValue
            name={name}
            value={value || undefined}
            disabled={disabled}
            onReset={() => {
              setDraft(null)
              setProblem(undefined)
              reset()
            }}
          />
        </>
      }
    />
  )
}
