// RN twin of web/components/datepicker — DatePicker.
import type { LabelsOf } from '@vessel-ui/core'
import { useLabels, useLocale } from '../theme/config'
import { useRef, useState } from 'react'
import { Keyboard, TextInput, type TextInputInstance } from 'react-native'
import { dayOrder, formatDay, readDay } from '@vessel-ui/core/internal'
import { ariaState, ui, useControlled, useMergedRef, useT } from './base'
import { IconButton } from './buttons'
import { Calendar, type CalendarOptions } from './calendar'
import { FieldBox, type FieldProps, inputWith, NO_OUTLINE } from './fieldbox'
import { Popover } from './popover'
import { boxStyle, handleProps, type StyleProps } from '../system'

/**
 * DatePicker: a date typed into a field the way the locale writes it, or picked from a Calendar that opens at its end.
 * The value is an ISO day (`2026-03-01`), whatever is shown. A text that is no date, or one that can't be picked, stays
 * there with a message, and the value is empty until it is put right.
 */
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
  open,
  defaultOpen,
  onOpenChange,
  label,
  placeholder,
  disabled,
  required,
  helper,
  error,
  icon,
  inputProps,
  inputRef,
  t: tp,
  ...box
}: FieldProps &
  CalendarOptions & {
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
  } & StyleProps) {
  const labels = useLabels('datePicker', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  // The text while it isn't the value written out: being typed, or no date.
  const [draft, setDraft] = useState<string | null>(null)
  const [problem, setProblem] = useState<string>()
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  // A day set from outside replaces what was typed.
  const [seen, setSeen] = useState(value)
  if (value !== seen) {
    setSeen(value)
    if (value) {
      setDraft(null)
      setProblem(undefined)
    }
  }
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
    setProblem(r.problem === 'format' ? labels.format : labels.range)
    if (value) setValue('')
  }
  const wrong = error ?? problem
  const title = labels.open
  return (
    <FieldBox
      {...{ t, label, required, helper, icon, disabled, focus }}
      error={wrong}
      onPress={() => input.current?.focus()}
      endPad={4}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <Popover
          align="end"
          offset={12}
          aria-label={title}
          t={t}
          style={{ padding: 12 }}
          open={disabled ? false : open}
          defaultOpen={defaultOpen}
          onOpenChange={(on) => {
            if (on) Keyboard.dismiss()
            onOpenChange?.(on)
          }}
          trigger={<IconButton icon="calendar_month" size={34} title={title} disabled={disabled} t={t} />}
        >
          {(close) => (
            <Calendar
              value={value}
              onChange={(day) => {
                put(day)
                close()
              }}
              {...{ min, max, isDayDisabled, locale, weekStart, labels: own, t }}
            />
          )}
        </Popover>
      }
    >
      <TextInput
        ref={useMergedRef(input, inputRef)}
        {...inputWith(
          {
            value: draft ?? (value ? formatDay(value, locale) : ''),
            placeholder: placeholder ?? labels.pattern(dayOrder(locale).pattern),
            placeholderTextColor: t.onVar,
            keyboardType: 'numbers-and-punctuation',
            accessibilityLabel: label ?? title,
            accessibilityHint: wrong ?? helper,
            ...ariaState({ disabled: !!disabled }),
            editable: !disabled,
            onFocus: () => setFocus(true),
            onBlur: () => {
              setFocus(false)
              read()
            },
            onSubmitEditing: read,
            onChangeText: (text) => {
              setDraft(text)
              setProblem(undefined)
            },
            style: {
              flex: 1,
              minWidth: 0,
              ...ui(400),
              fontSize: 14,
              fontVariant: ['tabular-nums'],
              color: t.on,
              ...NO_OUTLINE,
            },
          },
          inputProps,
        )}
      />
    </FieldBox>
  )
}
