// RN twin of web/components/stepper — Stepper.
import { useLabels } from '@vessel-ui/core/react'
import { useState } from 'react'
import { Pressable, Text, TextInput, View } from 'react-native'
import type { Theme, LabelsOf } from '@vessel-ui/core'
import { clamp, numberOf, stepBy } from '@vessel-ui/core/internal'
import { Icon } from '../icons/Icon'
import { ariaValue, mono, Squish, useT, rad } from './base'
import { NO_OUTLINE, ring } from './fieldbox'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** Numeric stepper: − value + on a pill; buttons dim at the limits; tap the value to type a number. */
export function Stepper({
  value,
  min = 0,
  max = 100,
  step = 1,
  suffix = '',
  disabled,
  onChange,
  'aria-label': ariaLabel,
  labels: own,
  t: tp,
  ...box
}: {
  value: number
  min?: number
  max?: number
  step?: number
  suffix?: string
  disabled?: boolean
  onChange: (v: number) => void
  /** Accessible name of the value. Default: `labels.name`. */
  'aria-label'?: string
  /** The buttons' accessible names, as on the DOM stepper. */
  labels?: LabelsOf<'stepper'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('stepper', own)
  const label = ariaLabel ?? labels.name
  const t = useT(tp)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState('')
  const fit = (v: number) => clamp(v, min, max)
  // canon: 84 wide with a unit, 64 without
  const w = suffix ? 84 : 64
  const btn = (icon: string, off: boolean, d: number, name: string) => (
    <Squish
      scale={0.88}
      disabled={off || disabled}
      a11y={{ label: name }}
      onPress={() => onChange(stepBy(value, d, min, max))}
      style={() => ({
        width: 36,
        height: 36,
        borderRadius: rad(t, 18),
        backgroundColor: t.s3,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: off ? 0.35 : 1,
      })}
    >
      <Icon name={icon} size={20} color={t.on} />
    </Squish>
  )
  return (
    <View
      pointerEvents={disabled ? 'none' : 'auto'}
      {...handleProps(box)}
      style={[
        {
          height: 44,
          borderRadius: rad(t, 22),
          backgroundColor: t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 4,
          paddingHorizontal: 2,
          alignSelf: 'flex-start',
          opacity: disabled ? 0.45 : 1,
          ...ring(editing && t.primary),
        },
        boxStyle(box),
      ]}
    >
      {btn('remove_bold', value <= min, -step, labels.decrease)}
      {editing ? (
        <TextInput
          autoFocus
          accessibilityLabel={label}
          keyboardType="numeric"
          value={draft}
          onChangeText={setDraft}
          onBlur={() => {
            const n = numberOf(draft)
            if (n !== null) onChange(fit(n))
            setEditing(false)
          }}
          style={{
            width: w,
            textAlign: 'center',
            ...mono(700),
            fontSize: 17,
            letterSpacing: -0.68,
            color: t.on,
            ...NO_OUTLINE,
          }}
        />
      ) : (
        <Pressable
          // The value reads as a slider-like control: swipe up / down steps it, a tap types a number.
          accessibilityRole="adjustable"
          accessibilityLabel={label}
          disabled={disabled}
          aria-disabled={disabled || undefined}
          {...ariaValue({ min, max, now: value, text: `${value}${suffix}` })}
          // Disabled: no swipes either — `pointerEvents` stops fingers, not a screen reader's actions.
          accessibilityActions={disabled ? [] : [{ name: 'increment' }, { name: 'decrement' }]}
          onAccessibilityAction={(e) => {
            if (!disabled) onChange(stepBy(value, e.nativeEvent.actionName === 'increment' ? step : -step, min, max))
          }}
          onPress={() => {
            setDraft(String(value))
            setEditing(true)
          }}
          style={{ minWidth: w, alignItems: 'center' }}
        >
          <Text style={{ ...mono(700), fontSize: 17, letterSpacing: -0.68, color: t.on }}>
            {value}
            {suffix ? <Text style={{ fontSize: 12, color: t.onVar }}> {suffix.trim()}</Text> : null}
          </Text>
        </Pressable>
      )}
      {btn('add_bold', value >= max, step, labels.increase)}
    </View>
  )
}
