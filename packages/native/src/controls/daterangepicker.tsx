// RN twin of web/components/daterangepicker — DateRangePicker.
import { useLabels, useLocale, useRangeField } from '@unspoken/vessel-ui-core/react'
import { type Ref, useRef, useState } from 'react'
import { Text, type TextInputInstance } from 'react-native'
import type { DayRange, LabelsOf } from '@unspoken/vessel-ui-core'
import { dayOrder } from '@unspoken/vessel-ui-core/internal'
import { sized, ui, useMergedRef, useT } from './base'
import { FieldBox, type FieldProps, type InputProps } from './fieldbox'
import { PickerInput, type PickerOpen, PickerPopup } from './pickerfield'
import { RangeCalendar, type RangeOptions } from './rangecalendar'
import { boxStyle, handleProps, type StyleProps } from '../system'

type HalfProps = InputProps & { ref?: Ref<TextInputInstance> }

/**
 * DateRangePicker: the first and the last day of a range, each typed into its own half of the field the way the locale
 * (or `format`) writes it, or both picked from a RangeCalendar that opens at its end. The value is two ISO days. A text
 * that is no date, one that can't be picked or one on the wrong side of the other end stays there with a message, and
 * that end is empty until it is put right.
 */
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
  open,
  defaultOpen,
  onOpenChange,
  label,
  'aria-label': ariaLabel,
  placeholder,
  disabled,
  readOnly,
  required,
  helper,
  error,
  icon,
  size,
  fromProps,
  toProps,
  t: tp,
  ...box
}: Omit<FieldProps, 'inputProps' | 'inputRef'> &
  PickerOpen &
  RangeOptions & {
    /** The first and the last day as `YYYY-MM-DD`, `''` for none (controlled). Leave out for an uncontrolled field. */
    value?: DayRange
    defaultValue?: DayRange
    /** How the days are written and typed, as in DatePicker. Default: the way of the `locale`. */
    format?: string
    /** Fires with both days as `YYYY-MM-DD`; one that isn't given yet, or can't be used, is `''`. */
    onChange?: (range: DayRange) => void
    /** Everything else for the two text inputs themselves, and their `ref`s. */
    fromProps?: HalfProps
    toProps?: HalfProps
    /** `open` names the button, `from` and `to` the two halves; `format`, `range`, `order` and `blocked` are said of
     * days that can't be used; the rest are the calendar's. */
    labels?: LabelsOf<'dateRangePicker'> & LabelsOf<'calendar'> & { pickEnd?: string }
  } & StyleProps) {
  const labels = useLabels('dateRangePicker', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const rules = { min, max, isDayDisabled, acrossDisabled, locale }
  const days = useRangeField({ value: valueProp, defaultValue, onChange, format, ...rules })
  const { pattern, named } = dayOrder({ locale, format })
  const problem = days.problems[0] ?? days.problems[1]
  const wrong = error ?? (problem && labels[problem])
  const [focus, setFocus] = useState<0 | 1>()
  const input = useRef<TextInputInstance>(null)
  const from = useMergedRef(input, fromProps?.ref)
  const half = (i: 0 | 1, { ref, ...given }: HalfProps = {}) => (
    <PickerInput
      {...{ t, named, disabled, readOnly, given }}
      inputRef={i ? ref : from}
      text={days.text[i]}
      placeholder={placeholder ?? labels.pattern(pattern)}
      label={[ariaLabel ?? label, i ? labels.to : labels.from].filter(Boolean).join(', ')}
      hint={wrong ?? helper}
      // One half hears that it lost the focus after the other got it, or before.
      setFocus={(on) => setFocus((was) => (on ? i : was === i ? undefined : was))}
      type={(text) => days.type(i, text)}
      read={() => days.read(i)}
    />
  )
  return (
    <FieldBox
      {...{ t, label, required, helper, icon, disabled, size }}
      error={wrong}
      focus={focus !== undefined}
      onPress={() => input.current?.focus()}
      endPad={4}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <PickerPopup
          {...{ t, icon: 'calendar_month', title: labels.open, size, open, defaultOpen, onOpenChange }}
          disabled={disabled || readOnly}
        >
          {(close) => (
            <RangeCalendar
              value={days.value}
              onChange={(picked) => {
                days.put(picked)
                close()
              }}
              {...{ ...rules, weekStart, t }}
              // The names of the halves are not those of the ends in the calendar.
              labels={own && { ...own, from: undefined, to: undefined }}
            />
          )}
        </PickerPopup>
      }
    >
      {half(0, fromProps)}
      <Text aria-hidden style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar })}>
        –
      </Text>
      {half(1, toProps)}
    </FieldBox>
  )
}
