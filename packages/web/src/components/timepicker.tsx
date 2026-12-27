'use client'
// TimePicker: a time of day typed into a field the way the locale writes it, or picked from a list that opens at its
// end. The value is "14:30", whatever is shown. Typing is read on Enter or when focus leaves the field, with or without
// a colon and with AM or PM ("1430", "2.30 pm"); ↓ in the field opens the list, at the chosen time or the present one.
// A text that is no time, or one that can't be picked, stays there with a message, and the value is empty until it is
// put right.
// In the list ↑ ↓ Home End move, digits jump to a time, Enter or Space picks, Esc closes.
// Parts: TextField's, under .vsl-field.vsl-date-picker.vsl-time-picker · Popover's, .vsl-time-picker__popover · __list,
// and Select's option parts. Tokens: see ./field, ./popover and ./select.
import { useLabels, useLocale, useTimeField } from '@vessel-ui/core/react'
import type { LabelsOf, TimeLimits } from '@vessel-ui/core'
import { timePattern } from '@vessel-ui/core/internal'
import { useEffect, useRef } from 'react'
import { useRovingKeys } from '../a11y'
import { cx } from '../system'
import { OptionRow, type SelectOption } from './options'
import { PickerField, type PickerFieldProps } from './pickerfield'
import './select.css'
import './timepicker.css'

export interface TimePickerProps extends PickerFieldProps, TimeLimits {
  /** The time as `HH:mm`, of 24 hours, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: string
  defaultValue?: string
  /** Fires with the time as `HH:mm`, or `''` when the field is emptied or holds no usable time. */
  onChange?: (time: string) => void
  /** Minutes between the times of the list. Any time can be typed. Default 30. */
  step?: number
  /** 12 hours with AM and PM, or 24. Default: the way of the `locale`. */
  hour12?: boolean
  /** Language the time is written in. Default: that of the VesselProvider, else the browser's. */
  locale?: string
  /** `open` names the button and the list, `format` is said of a text that is no time, `range` of a time that can't be
   * picked. */
  labels?: LabelsOf<'timePicker'>
}

export function TimePicker({
  value: valueProp,
  defaultValue,
  onChange,
  min,
  max,
  isTimeDisabled,
  step = 30,
  hour12,
  locale: ownLocale,
  labels: own,
  placeholder,
  error,
  className,
  ...field
}: TimePickerProps) {
  const labels = useLabels('timePicker', own)
  const locale = useLocale(ownLocale)
  const time = useTimeField({
    ...{ value: valueProp, defaultValue, onChange, min, max, isTimeDisabled, step, hour12, locale },
  })
  const { pattern, named } = timePattern({ locale, hour12 })
  return (
    <PickerField
      {...field}
      className={cx('vsl-time-picker', className)}
      state={time}
      button="schedule"
      title={labels.open}
      named={named}
      error={error ?? (time.problem && labels[time.problem])}
      placeholder={placeholder ?? labels.pattern(pattern)}
      popupClass="vsl-time-picker__popover"
      popup={(close) => (
        <TimeList
          {...time.list()}
          value={time.value.slice(0, 5)}
          label={labels.open}
          onPick={(picked) => {
            time.put(picked)
            close()
          }}
        />
      )}
    />
  )
}

function TimeList({
  options,
  at,
  value,
  label,
  onPick,
}: {
  options: SelectOption[]
  /** The one it opens at. */
  at: string | undefined
  value: string
  label: string
  onPick: (time: string) => void
}) {
  const list = useRef<HTMLDivElement>(null)
  const onKey = useRovingKeys({ items: '[role="option"]', orientation: 'vertical', loop: false, typeahead: true })
  // Opened with that time in the middle.
  useEffect(() => {
    const row = list.current?.querySelector<HTMLElement>('[data-autofocus]')
    const card = list.current?.parentElement
    if (row && card) card.scrollTop = row.offsetTop - (card.clientHeight - row.offsetHeight) / 2
  }, [])
  return (
    <div ref={list} role="listbox" aria-label={label} className="vsl-select__list" onKeyDown={onKey}>
      {options.map((o) => (
        <OptionRow
          key={o.value}
          o={o}
          selected={o.value === value}
          start={o.value === at}
          onPick={() => o.disabled || onPick(o.value)}
        />
      ))}
    </div>
  )
}
