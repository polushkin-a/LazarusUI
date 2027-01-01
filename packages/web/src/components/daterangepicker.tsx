'use client'
// DateRangePicker: the first and the last day of a range, each typed into its own half of the field the way the locale
// (or `format`) writes it, or both picked from a RangeCalendar that opens at its end.
// The value is two ISO days (["2026-03-01", "2026-03-05"]), whatever is shown. Typing is read on Enter or when focus
// leaves that half; ↓ opens the calendar. A text that is no date, one that can't be picked or one on the wrong side of
// the other end stays there with a message, and that end is empty until it is put right.
// Parts: TextField's, under .vsl-field.vsl-date-picker.vsl-date-range · __dash · Popover's and RangeCalendar's. Tokens:
// see ./field, ./popover and ./calendar.
import { useLabels, useLocale, useOpen, useRangeField } from '@unspoken/vessel-ui-core/react'
import type { DayLimits, DayRange, LabelsOf } from '@unspoken/vessel-ui-core'
import { dayOrder } from '@unspoken/vessel-ui-core/internal'
import { type KeyboardEvent, type Ref, useRef } from 'react'
import { chord, composing } from '../a11y'
import { FormValue, useDisabled, useProblem } from '../form'
import { Icon } from '../Icon'
import { type CSSVars, cx, useMergedRef } from '../system'
import { FieldFrame, fieldSizeVars } from './field'
import { PickerPopup, type PickerFieldProps } from './pickerfield'
import { RangeCalendar, type RangeCalendarProps } from './rangecalendar'
import { focusInside, type TextFieldProps, useFieldIds } from './textfield'
import './field.css'
import './textfield.css'
import './datepicker.css'

type InputProps = TextFieldProps['inputProps'] & { ref?: Ref<HTMLInputElement> }

export interface DateRangePickerProps
  extends Omit<
      PickerFieldProps,
      'value' | 'defaultValue' | 'inputProps' | 'inputRef' | 'startAdornment' | 'fieldHeight'
    >,
    DayLimits,
    Pick<RangeCalendarProps, 'locale' | 'weekStart' | 'acrossDisabled'> {
  /** The first and the last day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled field. */
  value?: DayRange
  defaultValue?: DayRange
  /** How the days are written and typed, as in DatePicker. Default: the way of the `locale`. */
  format?: string
  /** Fires with both days as `YYYY-MM-DD`; one that isn't given yet, or can't be used, is `''`. */
  onChange?: (range: DayRange) => void
  /** Everything else for the two `<input>`s themselves, and their `ref`s. */
  fromProps?: InputProps
  toProps?: InputProps
  /** `open` names the button, `from` and `to` the two halves; `format`, `range`, `order` and `blocked` are said of days
   * that can't be used; the rest are the calendar's. */
  labels?: LabelsOf<'dateRangePicker'> & LabelsOf<'calendar'> & { pickEnd?: string }
}

export function DateRangePicker({
  value: valueProp,
  defaultValue,
  onChange,
  min,
  max,
  isDayDisabled,
  acrossDisabled,
  locale: ownLocale,
  format,
  weekStart,
  labels: own,
  open: openProp,
  defaultOpen,
  onOpenChange,
  placeholder,
  icon,
  disabled: off,
  readOnly = false,
  name,
  size,
  autoFocus,
  fromProps,
  toProps,
  error,
  helper,
  required,
  className,
  style,
  'aria-label': ariaLabel,
  ...frame
}: DateRangePickerProps) {
  const labels = useLabels('dateRangePicker', own)
  const locale = useLocale(ownLocale)
  const [disabled, probe] = useDisabled(off)
  const rules = { min, max, isDayDisabled, acrossDisabled, locale }
  const days = useRangeField({ value: valueProp, defaultValue, onChange, format, ...rules })
  const locked = disabled || readOnly
  const [open, setOpen] = useOpen(openProp, defaultOpen, onOpenChange, locked)
  const { pattern, named } = dayOrder({ locale, format })
  const problem = days.problems[0] ?? days.problems[1]
  const wrong = error ?? (problem && labels[problem])
  const inputs = [useRef<HTMLInputElement>(null), useRef<HTMLInputElement>(null)] as const
  // The browser is told while an end is typed, the user once it was read.
  const [first, second] = days.now.problems
  useProblem(inputs[0], first && labels[first], !days.now.value[0])
  useProblem(inputs[1], second && labels[second], !days.now.value[1])
  const refs = [useMergedRef(inputs[0], fromProps?.ref), useMergedRef(inputs[1], toProps?.ref)] as const
  const from = useFieldIds(fromProps, required, wrong, helper)
  const to = useFieldIds(toProps, required, wrong, helper)
  // One line under the field describes both halves.
  const note = (wrong || helper) && from.frame.descriptionId
  const describedBy = (given?: InputProps) => [given?.['aria-describedby'], note].filter(Boolean).join(' ') || undefined

  const half = (i: 0 | 1, given: InputProps | undefined) => {
    const fixed = locked || given?.readOnly
    return (
      <input
        className="vsl-text-field__input"
        // The marks between the digits come by themselves.
        inputMode={named ? 'text' : 'numeric'}
        autoComplete="off"
        placeholder={placeholder ?? labels.pattern(pattern)}
        disabled={disabled}
        // biome-ignore lint/a11y/noAutofocus: only when the caller asks for it
        autoFocus={autoFocus && i === 0}
        aria-label={i ? labels.to : labels.from}
        {...given}
        ref={refs[i]}
        {...(i ? to : from).control}
        aria-describedby={describedBy(given)}
        aria-invalid={error || days.problems[i] ? true : undefined}
        readOnly={readOnly || given?.readOnly}
        value={days.text[i]}
        onChange={(e) => {
          given?.onChange?.(e)
          days.type(i, e.target.value)
        }}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          given?.onKeyDown?.(e)
          if (e.defaultPrevented || composing(e) || fixed) return
          if (e.key === 'Enter') days.read(i)
          else if (e.key === 'ArrowDown' && !chord(e)) {
            e.preventDefault()
            days.read(i)
            setOpen(true)
          }
        }}
        onBlur={(e) => {
          given?.onBlur?.(e)
          days.read(i)
        }}
      />
    )
  }
  const vars: CSSVars = { ...fieldSizeVars(size), ...style }
  return (
    <FieldFrame
      role="group"
      aria-label={ariaLabel}
      aria-labelledby={frame.label != null && !ariaLabel ? `${from.frame.htmlFor}-label` : undefined}
      {...frame}
      {...from.frame}
      className={cx('vsl-text-field vsl-date-picker vsl-date-range', className)}
      error={wrong}
      helper={helper}
      required={required}
      style={vars}
    >
      <div
        className="vsl-text-field__pill"
        onPointerDown={focusInside}
        data-invalid={wrong ? '' : undefined}
        data-disabled={disabled || undefined}
        data-icon={icon ? '' : undefined}
      >
        {icon && <Icon className="vsl-text-field__icon" name={icon} />}
        {half(0, fromProps)}
        <span className="vsl-date-range__dash" aria-hidden>
          –
        </span>
        {half(1, toProps)}
        <PickerPopup icon="calendar_month" title={labels.open} open={open} setOpen={setOpen} disabled={locked}>
          {(close) => (
            <RangeCalendar
              value={days.value}
              onChange={(picked) => {
                days.put(picked)
                close()
              }}
              {...rules}
              weekStart={weekStart}
              // The names of the halves are not those of the ends in the calendar.
              labels={own && { ...own, from: undefined, to: undefined }}
            />
          )}
        </PickerPopup>
      </div>
      <FormValue
        name={name}
        value={days.now.value.some(Boolean) ? days.now.value : undefined}
        disabled={disabled}
        probe={probe}
        onReset={days.reset}
      />
    </FieldFrame>
  )
}
