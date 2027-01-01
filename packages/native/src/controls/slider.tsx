// RN twin of web/components/slider — Slider: a two-tone 32 track, a 5×48 handle, a bubble while dragging, marks
// with labels, and the labelled, `compact` and `inline` (track 16, handle 4×32) forms.
import { fillOf, ruler, type SliderScale } from '@unspoken/vessel-ui-core/internal'
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import { Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { mono, ui, useT, rad, px, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { Bubble } from './sliderBubble'
import { sliderA11y } from './sliderA11y'
import { MarkLabels, MarkTicks } from './marks'
import { Halves, OriginFill, Track, useSlide } from './track'
import type { StyleProps } from '../system'

export interface SliderProps extends StyleProps, Pick<ControlFrameProps, 'aria-label' | 'error' | 'helper'> {
  /** Default 0. */
  min?: number
  /** Default 100. */
  max?: number
  /** Default 1; `null` stops at the `marks` only. */
  step?: number | null
  /** Marks on the track, at any values: a number, or `{ value, label, step }`. The label stands under its mark, and
   * its `step` holds from there to the next mark with one, for a scale that is fine at first and coarse later. The `compact` and
   * `inline` forms have no room to draw them, but stop at them all the same. */
  marks?: SliderScale['marks']
  /** `even`: the marks stand at even distances, however far apart their values are (0, 100, 1000, 10 000). */
  spacing?: SliderScale['spacing']
  /** Where the fill starts: `0` on a scale of -50 to 50 fills from the middle to either side. Default `min`. */
  origin?: number
  /** Controlled value; leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: number
  defaultValue?: number
  /** Fires with every step of a drag. */
  onChange?: (v: number) => void
  /** Fires once with the value a drag or a screen reader's swipe ended on: the time to save it. */
  onChangeEnd?: (v: number) => void
  /** The value as text (bubble, read-out, screen readers). Default: `format(value)`. */
  display?: string
  /** Turns the value into `display` when that isn't given. Default: a number as the VesselProvider's `locale` writes
   * it. */
  format?: (v: number) => string
  /** The pill form: track 8, handle 3×24, leading icon. */
  compact?: boolean
  /** The settings-row form: track 16, handle 4×32, no end dot. */
  inline?: boolean
  icon?: IconSource
  /** A title row above with the value big at the end. Also the accessible name. */
  label?: string
  /** Fill colour, or a function that picks it for the value. Default primary. */
  color?: string | ((v: number) => string)
  /** Show the value after the track. Default: when there is no `label`. */
  readout?: boolean
  disabled?: boolean
  /** Shows the value, but can't be changed. */
  readOnly?: boolean
  t?: Theme
}

export function Slider({
  min = 0,
  max = 100,
  step = 1,
  marks,
  spacing,
  origin,
  value: valueProp,
  defaultValue,
  display: displayProp,
  format,
  onChange: onChangeProp,
  onChangeEnd,
  compact,
  inline,
  icon,
  label,
  color,
  readout,
  disabled,
  readOnly,
  t: tp,
  ...frame
}: SliderProps) {
  const labels = useLabels('slider')
  const write = useNumberText()
  const t = useT(tp)
  const scale = ruler({ min, max, step, marks, spacing })
  const [raw, onChange] = useControlled(valueProp, defaultValue ?? min, onChangeProp)
  const value = scale.within(raw)
  const display = displayProp ?? (format ?? write)(value)
  const pct = scale.pct(value)
  const fill = fillOf(scale, value, origin)
  const c = (typeof color === 'function' ? color(value) : color) ?? t.primary
  const showReadout = readout ?? (compact || !label)
  const {
    dragging: drag,
    press,
    nudge,
  } = useSlide({ value, ruler: scale, onChange, onChangeEnd, inert: disabled || readOnly })
  const track = {
    press,
    ...sliderA11y(frame['aria-label'] ?? label ?? labels.name, scale, value, display, nudge),
    accessibilityHint: frame.error ?? frame.helper,
  }
  const off = { opacity: disabled ? 0.4 : 1, width: '100%' } as const
  const read = <Readout t={t} text={display} compact={compact} />
  // The handle at rest, and thinner and longer while it is dragged.
  const handle = (w: number, h: number, held: { w: number; h: number }, middle: number, fill: string) => (
    <View
      pointerEvents="none"
      style={sized(t, {
        position: 'absolute',
        left: `${pct}%`,
        top: middle - (drag ? held.h : h) / 2,
        width: drag ? held.w : w,
        height: drag ? held.h : h,
        marginLeft: -w / 2,
        borderRadius: rad(t, 2),
        backgroundColor: fill,
      })}
    />
  )
  // The two parts of the track around the handle, and over them the fill of a slider that starts at an origin.
  const bars = (o: { gap: number; h: number; top: number; outer: number; inner: number }) => (
    <>
      <Halves t={t} pct={pct} {...o} fill={origin === undefined ? c : t.pc} rest={t.pc} />
      {origin === undefined ? null : (
        <OriginFill {...{ t, fill, below: value < origin, gap: o.gap, h: o.h, top: o.top, near: o.inner, color: c }} />
      )}
    </>
  )
  const small = drag ? <Bubble t={t} pct={pct} bottom={36} h={24} fs={12} px={8} text={display} /> : null
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle: root, style }) => {
        if (compact)
          return (
            <View
              {...root}
              style={[
                sized(t, {
                  ...off,
                  minHeight: 40,
                  borderRadius: rad(t, 20),
                  backgroundColor: t.s2,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 12,
                  paddingHorizontal: 14,
                }),
                style,
              ]}
            >
              {icon ? <Icon name={icon} size={px(t, 19)} color={t.onVar} /> : null}
              <Track {...track} style={sized(t, { flex: 1, height: 32 })}>
                {bars({ gap: 5, h: 8, top: 12, outer: 4, inner: 2 })}
                {handle(3, 24, { w: 2, h: 28 }, 16, c)}
                {small}
              </Track>
              {showReadout ? read : null}
            </View>
          )
        if (inline)
          return (
            <View {...root} style={[sized(t, { ...off, flexDirection: 'row', alignItems: 'center', gap: 12 }), style]}>
              <Track {...track} style={sized(t, { flex: 1, height: 40 })}>
                {bars({ gap: 5, h: 16, top: 12, outer: 8, inner: 3 })}
                {handle(4, 32, { w: 3, h: 36 }, 20, c)}
                {small}
              </Track>
              {showReadout ? read : null}
            </View>
          )
        return (
          <View {...root} style={[sized(t, { ...off, gap: 6 }), style]}>
            {label ? <SliderHead t={t} label={label} value={display} color={c} /> : null}
            <View style={sized(t, { flexDirection: 'row', alignItems: 'flex-start', gap: 12 })}>
              <View style={sized(t, { flex: 1, gap: 6 })}>
                <Track {...track} style={sized(t, { height: 48, justifyContent: 'center' })}>
                  {bars({ gap: 7, h: 32, top: 8, outer: 16, inner: 6 })}
                  <View
                    pointerEvents="none"
                    style={sized(t, {
                      position: 'absolute',
                      end: 10,
                      width: 6,
                      height: 6,
                      borderRadius: rad(t, 3),
                      backgroundColor: t.primary,
                    })}
                  />
                  <MarkTicks t={t} marks={scale.marks} fill={fill} middle={24} />
                  <View
                    pointerEvents="none"
                    style={sized(t, {
                      position: 'absolute',
                      left: `${pct}%`,
                      marginLeft: -2.5,
                      width: drag ? 3 : 5,
                      height: 48,
                      borderRadius: rad(t, 3),
                      backgroundColor: c,
                    })}
                  />
                  {drag ? <Bubble t={t} pct={pct} bottom={44} h={30} fs={13} px={10} text={display} /> : null}
                </Track>
                <MarkLabels t={t} marks={scale.marks} />
              </View>
              {/* in the middle of the track, whatever stands under it */}
              {showReadout ? <View style={sized(t, { height: 48, justifyContent: 'center' })}>{read}</View> : null}
            </View>
          </View>
        )
      }}
    </ControlFrame>
  )
}

/** The value at the end of a slider's track. */
export function Readout({ t, text, compact }: { t: Theme; text: string; compact?: boolean }) {
  return (
    <Text
      numberOfLines={1}
      style={sized(t, {
        ...mono(700),
        fontSize: compact ? 13 : 15,
        minWidth: compact ? 44 : 48,
        textAlign: 'right',
        color: t.on,
      })}
    >
      {text}
    </Text>
  )
}

/** The title row of the sliders: the name, and the value big at the end. */
export function SliderHead({ t, label, value, color }: { t: Theme; label: string; value: string; color: string }) {
  return (
    <View style={sized(t, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 })}>
      <Text style={sized(t, { flexShrink: 1, ...ui(600), fontSize: 13.5, color: t.on })}>{label}</Text>
      <Text style={sized(t, { ...mono(700), fontSize: 20, letterSpacing: -1, color })}>{value}</Text>
    </View>
  )
}
