// RN twin of web/components/fader — Fader: a 64 tall track with ticks at its marks, under a handle in the text colour.
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { eighths, fillOf, ruler, type SliderScale } from '@unspoken/vessel-ui-core/internal'
import { Text, View } from 'react-native'
import { mono, ui, useT, rad, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { sliderA11y } from './sliderA11y'
import { MarkLabels, MarkTicks } from './marks'
import { Halves, OriginFill, Track, useSlide } from './track'
import type { StyleProps } from '../system'

export function Fader({
  label,
  value: valueProp,
  defaultValue,
  min = 0,
  max = 100,
  step = 1,
  marks,
  spacing,
  origin,
  suffix = '%',
  format,
  color,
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
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled fader. */
  value?: number
  defaultValue?: number
  min?: number
  max?: number
  /** Default 1; `null` stops at the `marks` only. */
  step?: number | null
  /** Marks on the track, at any values: a number, or `{ value, label, step }`. The label stands under its mark, and
   * its `step` holds from there to the next mark with one, for a scale that is fine at first and coarse later.
   * Default: a tick at every eighth, and the limits under the track. */
  marks?: SliderScale['marks']
  /** `even`: the marks stand at even distances, however far apart their values are (0, 100, 1000, 10 000). */
  spacing?: SliderScale['spacing']
  /** Where the fill starts: `0` on a scale of -50 to 50 fills from the middle to either side. Default `min`. */
  origin?: number
  /** Unit after the value. Default `%`. */
  suffix?: string
  /** The value as text. Default: a number as the VesselProvider's `locale` writes it. */
  format?: (v: number) => string
  /** Colour of the fill and the value, or a function that picks it for the value, say to warn of a level that is too
   * high; `undefined` leaves the default. */
  color?: string | ((v: number) => string | undefined)
  disabled?: boolean
  /** Shows the value, but can't be changed. */
  readOnly?: boolean
  /** `readOnly` stands after the title. */
  labels?: LabelsOf<'fader'>
  /** Fires with every step of a drag. */
  onChange?: (v: number) => void
  /** Fires once with the value a drag or a screen reader's swipe ended on: the time to save it. */
  onChangeEnd?: (v: number) => void
  t?: Theme
} & Pick<ControlFrameProps, 'aria-label' | 'error' | 'helper'> &
  StyleProps) {
  const labels = useLabels('fader', own)
  const write = useNumberText()
  const t = useT(tp)
  const read = format ?? write
  const scale = ruler({ min, max, step, marks: marks ?? eighths(min, max, read), spacing })
  const [raw, onChange] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const value = scale.within(raw)
  const {
    dragging: drag,
    press,
    nudge,
  } = useSlide({ value, ruler: scale, onChange, onChangeEnd, inert: disabled || readOnly })
  const pct = scale.pct(value)
  const fill = fillOf(scale, value, origin)
  const tone = typeof color === 'function' ? color(value) : color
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
            <Text style={sized(t, { ...mono(700), fontSize: 24, letterSpacing: -1.2, color: tone ?? t.on })}>
              {read(value)}
              {suffix ? (
                <Text style={sized(t, { fontSize: 13, letterSpacing: 0, color: t.onVar })}>{suffix}</Text>
              ) : null}
            </Text>
          </View>
          <Track
            press={press}
            {...sliderA11y(frame['aria-label'] ?? label, scale, value, `${read(value)}${suffix}`, nudge)}
            accessibilityHint={frame.error ?? frame.helper}
            style={sized(t, { height: 64 })}
          >
            <Halves
              {...{ t, pct, gap: 8, top: 0, outer: 22, inner: 8, rest: t.track }}
              fill={origin === undefined ? (tone ?? t.primary) : t.track}
            />
            {origin === undefined ? null : (
              <OriginFill
                {...{ t, fill, gap: 8, top: 0, h: 64, near: 8 }}
                below={value < origin}
                color={tone ?? t.primary}
              />
            )}
            <MarkTicks t={t} marks={scale.marks} fill={fill} middle={32} tall />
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
          <MarkLabels t={t} marks={scale.marks} tall />
        </View>
      )}
    </ControlFrame>
  )
}
