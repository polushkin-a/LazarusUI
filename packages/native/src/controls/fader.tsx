// RN twin of web/components/fader — VolumeFader: a 64 tall track with ticks every 12.5%, a 3×24 detent at 100%, in the
// warning colour above 150% and the critical one at the bottom, under a handle in the text colour.
import { useControlled, useLabels, useNumberText } from '@vessel-ui/core/react'
import type { LabelsOf, Theme } from '@vessel-ui/core'
import { Text, View } from 'react-native'
import { mono, ui, useT, rad, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { sliderA11y } from './sliderA11y'
import { Halves, Track, useSlide } from './track'
import type { StyleProps } from '../system'

const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export function VolumeFader({
  label,
  value: valueProp,
  defaultValue = 100,
  min = 0,
  max = 200,
  step = 5,
  warnAbove = 150,
  detent = 100,
  disabled,
  readOnly,
  labels: own,
  onChange: onChangeProp,
  onChangeEnd,
  t: tp,
  ...frame
}: {
  /** Title above the track (also the accessible name). */
  label: string
  /** Controlled value (percent); leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  step?: number
  /** Above this the value takes the warning colour. Default 150. */
  warnAbove?: number
  /** The long tick. Default 100; `null` for none. */
  detent?: number | null
  disabled?: boolean
  /** Shows the value, but can't be changed. */
  readOnly?: boolean
  /** `default` stands in the middle of the scale, `readOnly` after the title. */
  labels?: LabelsOf<'volumeFader'>
  /** Fires with every step of a drag. */
  onChange?: (v: number) => void
  /** Fires once with the value a drag or a screen reader's swipe ended on: the time to save it. */
  onChangeEnd?: (v: number) => void
  t?: Theme
} & Pick<ControlFrameProps, 'aria-label' | 'error' | 'helper'> &
  StyleProps) {
  const labels = useLabels('volumeFader', own)
  const write = useNumberText()
  const t = useT(tp)
  const [value, onChange] = useControlled(valueProp, defaultValue, onChangeProp)
  const {
    dragging: drag,
    press,
    nudge,
  } = useSlide({ value, min, max, step, onChange, onChangeEnd, inert: disabled || readOnly })
  const place = (v: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0)
  const pct = place(value)
  const level = value <= min ? t.crit : value > warnAbove ? t.warn : undefined
  // ticks 2×12 at .5; the detent 3×24 at .9 (hidden while the handle sits on it)
  const tick = (at: number, long?: boolean) => (
    <View
      key={`${at}-${long ? 'l' : 's'}`}
      pointerEvents="none"
      style={sized(t, {
        position: 'absolute',
        left: `${at}%`,
        top: 32 - (long ? 12 : 6),
        marginLeft: long ? -1.5 : -1,
        width: long ? 3 : 2,
        height: long ? 24 : 12,
        borderRadius: rad(t, 2),
        backgroundColor: at < pct ? t.onPrimary : t.onVar,
        opacity: long ? 0.9 : 0.5,
      })}
    />
  )
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle, style }) => (
        <View
          {...handle}
          style={[sized(t, { gap: 8, opacity: disabled || readOnly ? 0.45 : 1, alignSelf: 'stretch' }), style]}
        >
          <View
            style={sized(t, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 })}
          >
            <Text style={sized(t, { flexShrink: 1, ...ui(700), fontSize: 14, color: t.on })}>
              {label}
              {readOnly ? (
                <Text style={sized(t, { ...ui(600), fontSize: 12, color: t.onVar })}> · {labels.readOnly}</Text>
              ) : null}
            </Text>
            <Text style={sized(t, { ...mono(700), fontSize: 24, letterSpacing: -1.2, color: level ?? t.on })}>
              {write(value)}
              <Text style={sized(t, { fontSize: 13, letterSpacing: 0, color: t.onVar })}>%</Text>
            </Text>
          </View>
          <Track
            press={press}
            {...sliderA11y(frame['aria-label'] ?? label, min, max, step, value, `${write(value)} %`, nudge)}
            accessibilityHint={frame.error ?? frame.helper}
            style={sized(t, { height: 64 })}
          >
            <Halves t={t} pct={pct} gap={8} top={0} outer={22} inner={8} fill={level ?? t.primary} rest={t.track} />
            {TICKS.map((k) => tick(k))}
            {detent !== null && detent > min && detent < max && value !== detent ? tick(place(detent), true) : null}
            <View
              pointerEvents="none"
              style={sized(t, {
                position: 'absolute',
                left: `${pct}%`,
                top: -4,
                bottom: -4,
                width: drag ? 4 : 6,
                marginLeft: drag ? -2 : -3,
                borderRadius: rad(t, 3),
                backgroundColor: t.on,
              })}
            />
          </Track>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {[write(min), labels.default, write(max)].map((s, i) => (
              <Text key={s} style={sized(t, { ...mono(600), fontSize: 12, color: i === 1 ? t.on : t.onVar })}>
                {s}
              </Text>
            ))}
          </View>
        </View>
      )}
    </ControlFrame>
  )
}
