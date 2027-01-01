// RN twin of web/components/numberfield — NumberField.
import { useLabels, useLocale, useNumberField } from '@unspoken/vessel-ui-core/react'
import { useEffect, useRef, useState } from 'react'
import { Pressable, Text, TextInput, type TextInputInstance, View } from 'react-native'
import type { NumberFormat, LabelsOf } from '@unspoken/vessel-ui-core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaState, mono, pstate, ui, useMergedRef, useT, rad, px, sized } from './base'
import { FieldBox, type FieldProps, inputWith, BARE_INPUT, numberKeyboard } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

// Inside the pill and its ring.
const BUTTON = { default: 32, medium: 32, small: 28 }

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
  'aria-label': ariaLabel,
  placeholder,
  disabled,
  readOnly,
  inputProps,
  inputRef,
  t: tp,
  required,
  helper,
  error,
  icon,
  size,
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
  const num = useNumberField({
    ...{ value: valueProp, defaultValue, onChange, min, max, locale, format },
    disabled: disabled || readOnly,
    hideButtons,
  })
  const { stepTo, release } = num
  const [focus, setFocus] = useState(false)
  const input = useRef<TextInputInstance>(null)
  // A selection distinguishes typing over a few digits from pasting a new number with the same prefix.
  const whole = useRef<boolean>(undefined)
  useEffect(() => {
    // react-native-web exposes the underlying input. Capture the selection before the browser moves it.
    const el = input.current
    if (typeof HTMLInputElement === 'undefined' || !(el instanceof HTMLInputElement)) return
    const before = (e: InputEvent) => {
      const known = e.inputType === 'insertText' || e.inputType === 'insertFromPaste'
      whole.current = known ? el.selectionStart === 0 && el.selectionEnd === el.value.length : undefined
    }
    el.addEventListener('beforeinput', before)
    return () => el.removeEventListener('beforeinput', before)
  }, [])
  const button = (d: number, name: string, title: string) => {
    const off = disabled || readOnly || num.atEnd(d)
    return (
      <Pressable
        {...a11yProps({ label: title }, off)}
        disabled={off}
        hitSlop={4}
        onPress={() => stepTo(d)}
        // `onLongPress` has waited already.
        onLongPress={() => num.hold(d, 60)}
        delayLongPress={400}
        onPressOut={release}
        style={(s) =>
          sized(t, {
            width: BUTTON[size ?? 'default'],
            height: BUTTON[size ?? 'default'],
            borderRadius: rad(t, 12),
            alignItems: 'center',
            justifyContent: 'center',
            opacity: off && !disabled ? 0.35 : 1,
            backgroundColor: pstate(s).pressed ? t.pc : pstate(s).hovered && !off ? t.s1 : 'transparent',
          })
        }
      >
        {(s) => <Icon name={name} size={px(t, 19)} color={pstate(s).pressed ? t.onPc : t.on} />}
      </Pressable>
    )
  }
  return (
    <FieldBox
      {...{ t, label, required, helper, error, icon, disabled, focus, size }}
      onPress={() => input.current?.focus()}
      endPad={hideButtons ? 12 : 4}
      box={boxStyle(box)}
      handle={handleProps(box)}
      end={
        <>
          {suffix ? <Text style={sized(t, { ...ui(400), fontSize: 14, color: t.onVar })}>{suffix}</Text> : null}
          {hideButtons ? null : (
            <View style={sized(t, { flexDirection: 'row', gap: 2 })}>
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
            value: num.text,
            placeholder,
            placeholderTextColor: t.onVar,
            keyboardType: numberKeyboard(min),
            accessibilityLabel: ariaLabel ?? label ?? placeholder,
            accessibilityHint: error ?? helper,
            ...ariaState({ disabled: !!disabled }),
            editable: !disabled && !readOnly,
            onFocus: () => setFocus(true),
            onBlur: () => {
              whole.current = undefined
              setFocus(false)
              if (num.typing) num.settle()
            },
            onSelectionChange: (event) => {
              const { start, end } = event.nativeEvent.selection
              whole.current = start === end ? undefined : start === 0 && end === num.text.length
            },
            onChangeText: (text) => {
              num.type(text, whole.current)
              whole.current = undefined
            },
            style: sized(t, {
              flex: 1,
              minWidth: 0,
              ...(suffix ? mono(400) : ui(400)),
              fontSize: 14,
              color: t.on,
              ...BARE_INPUT,
            }),
          },
          inputProps,
        )}
      />
    </FieldBox>
  )
}
