// RN twin of web/components/numberfield — NumberField.
import { useEffect, useRef, useState } from 'react'
import { Platform, Pressable, Text, TextInput, type TextInputInstance, View } from 'react-native'
import type { NumberFormat, LabelsOf } from '@vessel-ui/core'
import { readNumber, stepNumber, writeNumber } from '@vessel-ui/core/internal'
import { useLabels, useLocale } from '../theme/config'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useControlled, useMergedRef, useT } from './base'
import { FieldBox, type FieldProps, inputWith, NO_OUTLINE } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

/**
 * NumberField: a number typed into a field, written the way the locale writes it, with − and + at the end (held down,
 * they go on). Typing becomes a number when the field loses focus; an empty field is `null`. For a short range that is
 * mostly stepped through, see Stepper.
 */
export function NumberField({
  value: valueProp,
  defaultValue = null,
  onChange,
  min = -Infinity,
  max = Infinity,
  step = 1,
  locale: ownLocale,
  format,
  suffix,
  hideButtons,
  labels: own,
  label,
  placeholder,
  disabled,
  inputProps,
  inputRef,
  t: tp,
  required,
  helper,
  error,
  icon,
  ...box
}: FieldProps &
  NumberFormat & {
    /** Controlled value, `null` when empty; leave out (with `defaultValue`) for an uncontrolled field. */
    value?: number | null
    defaultValue?: number | null
    /** Fires on a step at once, for a typed number when the field loses focus. */
    onChange?: (v: number | null) => void
    min?: number
    max?: number
    step?: number
    /** A unit after the number. */
    suffix?: string
    /** Leave out − and +. */
    hideButtons?: boolean
    /** Accessible names of the buttons. */
    labels?: LabelsOf<'numberField'>
  } & StyleProps) {
  const labels = useLabels('numberField', own)
  const locale = useLocale(ownLocale)
  const t = useT(tp)
  const [value, setValue] = useControlled<number | null>(valueProp, defaultValue, onChange)
  // What is being typed; `null` while the field shows its value.
  const [draft, setDraft] = useState<string | null>(null)
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  const now = draft === null ? value : readNumber(draft, value, { locale, format, min, max })
  const put = (v: number | null) => {
    setDraft(null)
    if (v !== value) setValue(v)
  }
  const stepTo = (d: number) => put(stepNumber(now, d, min, max))

  // Held down, a button goes on stepping. The timer runs the newest `stepTo`.
  const latest = useRef(stepTo)
  latest.current = stepTo
  const timer = useRef<ReturnType<typeof setInterval>>(undefined)
  const way = useRef(0)
  const release = () => clearInterval(timer.current)
  useEffect(() => release, [])
  const atEnd = (d: number) => now !== null && (d > 0 ? now >= max : now <= min)
  // At a limit, or with the field, the button is disabled, and a disabled button hears no release.
  useEffect(() => {
    if (disabled || (now !== null && (way.current > 0 ? now >= max : now <= min))) release()
  }, [now, min, max, disabled])

  const button = (d: number, name: string, title: string) => {
    const off = disabled || atEnd(d)
    return (
      <Pressable
        {...a11yProps({ label: title }, off)}
        disabled={off}
        hitSlop={4}
        onPress={() => stepTo(d)}
        onLongPress={() => {
          way.current = d
          stepTo(d)
          release()
          timer.current = setInterval(() => latest.current(d), 60)
        }}
        delayLongPress={400}
        onPressOut={release}
        style={(s) => ({
          width: 32,
          height: 32,
          borderRadius: 12,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: off && !disabled ? 0.35 : 1,
          backgroundColor: pstate(s).pressed ? t.pc : pstate(s).hovered && !off ? t.s1 : 'transparent',
        })}
      >
        {(s) => <Icon name={name} size={19} color={pstate(s).pressed ? t.onPc : t.on} />}
      </Pressable>
    )
  }
  return (
    <FieldBox
      {...{ t, label, required, helper, error, icon, disabled, focus }}
      onPress={() => input.current?.focus()}
      endPad={hideButtons ? 12 : 4}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <>
          {suffix ? <Text style={{ ...ui(400), fontSize: 14, color: t.onVar }}>{suffix}</Text> : null}
          {hideButtons ? null : (
            <View style={{ flexDirection: 'row', gap: 2 }}>
              {button(-step, 'remove', labels.decrease)}
              {button(step, 'add', labels.increase)}
            </View>
          )}
        </>
      }
    >
      <TextInput
        ref={useMergedRef(input, inputRef)}
        {...inputWith(
          {
            value: draft ?? writeNumber(value, { locale, format }),
            placeholder,
            placeholderTextColor: t.onVar,
            // The decimal pad of iOS has no minus.
            keyboardType: min >= 0 ? 'decimal-pad' : Platform.OS === 'ios' ? 'numbers-and-punctuation' : 'numeric',
            accessibilityLabel: label ?? placeholder,
            accessibilityHint: error ?? helper,
            ...ariaState({ disabled: !!disabled }),
            editable: !disabled,
            onFocus: () => setFocus(true),
            onBlur: () => {
              setFocus(false)
              if (draft !== null) put(now)
            },
            onChangeText: setDraft,
            style: {
              flex: 1,
              minWidth: 0,
              ...(suffix ? mono(400) : ui(400)),
              fontSize: 14,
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
