// RN twin of web/components/stepper — Stepper.
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { clamp, numberOf, stepBy } from '@unspoken/vessel-ui-core/internal'
import { Icon } from '../icons/Icon'
import { ariaValue, mono, Squish, useT, rad, px, sized } from './base'
import { BARE_INPUT, ControlFrame, type ControlFrameProps, numberKeyboard, ring } from './fieldbox'
import type { StyleProps } from '../system'

/** Numeric stepper: − value + on a pill; buttons dim at the limits; tap the value to type a number. */
export function Stepper({
  value: valueProp,
  defaultValue = 0,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  valueWidth,
  parse = (s) => numberOf(s) ?? Number.NaN,
  format: ownFormat,
  onChange,
  labels: own,
  t: tp,
  ...frame
}: {
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled stepper. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  /** Unit after the number (`ms`, `%`). */
  suffix?: string
  disabled?: boolean
  /** Width of the value. Default 84 with a unit, 64 without. */
  valueWidth?: number
  /** Turn a typed string into a number (default: a number, with a decimal point or comma). */
  parse?: (s: string) => number
  /** How the value reads. Default: as the VesselProvider's `locale` writes a number. */
  format?: (v: number) => string
  onChange?: (v: number) => void
  /** The buttons' accessible names, as on the DOM stepper; `name` is that of the value without a `label`. */
  labels?: LabelsOf<'stepper'>
  t?: Theme
} & Omit<ControlFrameProps, 'required'> &
  StyleProps) {
  const labels = useLabels('stepper', own)
  const write = useNumberText()
  const format = ownFormat ?? write
  const t = useT(tp)
  const [value, setValue] = useControlled(valueProp, defaultValue, onChange)
  const [editing, setEditing] = useState(false)
  // Turned off while a number is typed, it stops the typing, and does not take the focus back when it is on again.
  if (disabled && editing) setEditing(false)
  const [draft, setDraft] = useState('')
  const set = (v: number) => {
    if (v !== value) setValue(v)
  }
  const w = valueWidth ?? (suffix ? 84 : 64)
  const btn = (icon: string, off: boolean, d: number, name: string) => (
    <Squish
      scale={0.88}
      disabled={off || disabled}
      a11y={{ label: name }}
      onPress={() => set(stepBy(value, d, min, max))}
      style={() =>
        sized(t, {
          width: 36,
          height: 36,
          borderRadius: rad(t, 18),
          backgroundColor: t.s3,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: off ? 0.35 : 1,
        })
      }
    >
      <Icon name={icon} size={px(t, 20)} color={t.on} />
    </Squish>
  )
  return (
    <ControlFrame t={t} props={frame} inline>
      {({ handle, style, a11y }) => {
        const label = a11y.accessibilityLabel ?? labels.name
        return (
          <View
            pointerEvents={disabled ? 'none' : 'auto'}
            {...handle}
            style={[
              sized(t, {
                minHeight: 44,
                borderRadius: rad(t, 22),
                backgroundColor: t.s2,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                alignSelf: 'flex-start',
                opacity: disabled ? 0.45 : 1,
                ...ring(t, editing ? t.primary : frame.error && t.crit, 2),
              }),
              style,
            ]}
          >
            {btn('remove_bold', value <= min, -step, labels.decrease)}
            {editing ? (
              <TextInput
                autoFocus
                accessibilityLabel={label}
                accessibilityHint={a11y.accessibilityHint}
                keyboardType={numberKeyboard(min)}
                value={draft}
                onChangeText={setDraft}
                onBlur={() => {
                  const n = parse(draft)
                  if (draft.trim() !== '' && !Number.isNaN(n)) set(clamp(n, min, max))
                  setEditing(false)
                }}
                style={sized(t, {
                  width: w,
                  textAlign: 'center',
                  ...mono(700),
                  fontSize: 17,
                  letterSpacing: -0.68,
                  color: t.on,
                  ...BARE_INPUT,
                })}
              />
            ) : (
              <Pressable
                // The value reads as a slider-like control: swipe up / down steps it, a tap types a number.
                accessibilityRole="adjustable"
                accessibilityLabel={label}
                accessibilityHint={a11y.accessibilityHint}
                disabled={disabled}
                aria-disabled={disabled || undefined}
                {...ariaValue({ min, max, now: value, text: `${format(value)}${suffix}` })}
                // Disabled: no swipes either — `pointerEvents` stops fingers, not a screen reader's actions.
                accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
                onAccessibilityAction={(e) => {
                  if (!disabled) set(stepBy(value, e.nativeEvent.actionName === 'increment' ? step : -step, min, max))
                }}
                onPress={() => {
                  setDraft(String(value))
                  setEditing(true)
                }}
                style={sized(t, { minWidth: w, alignItems: 'center' })}
              >
                <Text style={sized(t, { ...mono(700), fontSize: 17, letterSpacing: -0.68, color: t.on })}>
                  {format(value)}
                  {suffix ? <Text style={sized(t, { fontSize: 12, color: t.onVar })}> {suffix.trim()}</Text> : null}
                </Text>
              </Pressable>
            )}
            {btn('add_bold', value >= max, step, labels.increase)}
          </View>
        )
      }}
    </ControlFrame>
  )
}
