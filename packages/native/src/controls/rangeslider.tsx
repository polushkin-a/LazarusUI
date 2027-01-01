// RN twin of web/components/rangeslider — RangeSlider.
import { useControlled, useLabels, useNumberText } from '@unspoken/vessel-ui-core/react'
import { useRef, useState } from 'react'
import { Text, View } from 'react-native'
import type { RangeValue, Theme, LabelsOf } from '@unspoken/vessel-ui-core'
import { endLimits, endsOf, moveEnd, nearestEnd, ruler, type SliderScale } from '@unspoken/vessel-ui-core/internal'
import { mono, useT, rad, sized } from './base'
import { ControlFrame, type ControlFrameProps } from './fieldbox'
import { MarkLabels, MarkTicks } from './marks'
import { SliderHead } from './slider'
import { sliderA11y } from './sliderA11y'
import { Bubble } from './sliderBubble'
import { Track, useTrackPress } from './track'
import type { StyleProps } from '../system'

/**
 * RangeSlider: a Slider with two handles, for a price or a period. A handle stops at the other one (or `minGap` before
 * it); a press on the track moves the nearer handle.
 */
export function RangeSlider({
  min = 0,
  max = 100,
  step = 1,
  marks,
  spacing,
  minGap = 0,
  value: valueProp,
  defaultValue,
  onChange,
  onChangeEnd,
  format: ownFormat,
  label,
  color,
  readout = !label,
  disabled,
  readOnly,
  labels: own,
  t: tp,
  ...frame
}: {
  min?: number
  max?: number
  /** Default 1; `null` stops at the `marks` only. */
  step?: number | null
  /** Marks on the track, at any values: a number, or `{ value, label, step }`. The label stands under its mark, and
   * its `step` holds from there to the next mark with one, for a scale that is fine at first and coarse later. */
  marks?: SliderScale['marks']
  /** `even`: the marks stand at even distances, however far apart their values are (0, 100, 1000, 10 000). */
  spacing?: SliderScale['spacing']
  /** Least distance between the handles. Default 0. */
  minGap?: number
  /** Controlled ends, the lower one first; leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: RangeValue
  /** Default `[min, max]`. */
  defaultValue?: RangeValue
  /** Fires with every step of a drag. */
  onChange?: (v: RangeValue) => void
  /** Fires once with the range a drag or a screen reader's swipe ended on: the time to save it. */
  onChangeEnd?: (v: RangeValue) => void
  /** Turns an end into text (bubble, read-out, screen readers). Default: a number as the VesselProvider's `locale`
   * writes it. */
  format?: (v: number) => string
  /** A title row above with the range on the right. */
  label?: string
  /** Fill colour. Default primary. */
  color?: string
  /** Show the range to the right of the track. Default: when there is no `label`. */
  readout?: boolean
  disabled?: boolean
  /** Shows the range, but can't be changed. */
  readOnly?: boolean
  /** Accessible names of the handles, said after the slider's own. Default `Minimum` and `Maximum`. */
  labels?: LabelsOf<'rangeSlider'>
  t?: Theme
} & Pick<ControlFrameProps, 'aria-label' | 'error' | 'helper'> &
  StyleProps) {
  const labels = useLabels('rangeSlider', own)
  const write = useNumberText()
  const format = ownFormat ?? write
  const t = useT(tp)
  const inert = disabled || readOnly
  const scale = ruler({ min, max, step, marks, spacing })
  const [raw, setValue] = useControlled<RangeValue>(valueProp, defaultValue ?? [min, max], onChange)
  const value = endsOf(raw, scale)
  // The end being dragged; 'either' while both are at one spot and the first move has yet to pick one.
  const [drag, setDrag] = useState<0 | 1 | 'either' | null>(null)
  const fill = color ?? t.primary
  const [a, b] = [scale.pct(value[0]), scale.pct(value[1])]
  const text = `${format(value[0])} – ${format(value[1])}`
  // What a drag has asked for so far, and the range it began with: it may end before the last change is drawn.
  const held = useRef<0 | 1 | null>(null)
  const asked = useRef(value)
  const from = useRef(value)
  const differ = (a: RangeValue, b: RangeValue) => a[0] !== b[0] || a[1] !== b[1]
  const move = (i: 0 | 1, v: number) => {
    // The limits may have moved since the drag began.
    const next = moveEnd(endsOf(asked.current, scale), i, v, { ruler: scale, gap: minGap })
    if (!differ(next, asked.current)) return
    asked.current = next
    setValue(next)
  }
  const ended = () => differ(asked.current, from.current) && onChangeEnd?.(endsOf(asked.current, scale))
  /** `down`: where the finger came down, which decides the end it takes; from one spot the way it goes does. */
  const to = (at: number, down = at) => {
    const [v, first] = [at, down].map(scale.valueAt) as [number, number]
    held.current ??= nearestEnd(asked.current, first)
    setDrag(held.current ?? 'either')
    if (held.current !== null) move(held.current, v)
  }
  const press = useTrackPress(
    {
      onStart: (at, down) => {
        held.current = null
        from.current = asked.current = value
        to(at, down)
      },
      onMove: (at) => to(at),
      onEnd: () => {
        setDrag(null)
        ended()
      },
    },
    inert,
  )
  const swipe = (i: 0 | 1) => (v: number) => {
    from.current = asked.current = value
    move(i, v)
    ended()
  }
  const bar = (left: number, right: number, color: string, first: boolean, last: boolean) => (
    <View
      style={sized(t, {
        pointerEvents: 'none',
        position: 'absolute',
        top: 8,
        height: 32,
        left: `${left}%`,
        right: `${100 - right}%`,
        paddingLeft: first ? 0 : 7,
        paddingRight: last ? 0 : 7,
      })}
    >
      <View
        style={sized(t, {
          flex: 1,
          backgroundColor: color,
          borderTopLeftRadius: rad(t, first ? 16 : 6),
          borderBottomLeftRadius: rad(t, first ? 16 : 6),
          borderTopRightRadius: rad(t, last ? 16 : 6),
          borderBottomRightRadius: rad(t, last ? 16 : 6),
        })}
      />
    </View>
  )
  const handle = (i: 0 | 1) => {
    const own = i ? labels.max : labels.min
    const name = [frame['aria-label'] ?? label, own].filter(Boolean).join(', ')
    const [lo, hi] = endLimits(value, i, { ruler: scale, gap: minGap })
    const reach = { min: lo, max: hi, next: scale.next }
    return (
      <View
        {...sliderA11y(name, reach, value[i], format(value[i]), inert ? undefined : swipe(i))}
        accessibilityHint={frame.error ?? frame.helper}
        // Wider than it looks, for the frame a screen reader draws around it.
        style={sized(t, {
          pointerEvents: 'none',
          position: 'absolute',
          left: `${i ? b : a}%`,
          top: 0,
          bottom: 0,
          width: 24,
          marginLeft: -12,
          alignItems: 'center',
        })}
      >
        <View
          style={sized(t, { width: drag === i ? 3 : 5, height: 48, borderRadius: rad(t, 3), backgroundColor: fill })}
        />
      </View>
    )
  }
  return (
    <ControlFrame t={t} props={frame}>
      {({ handle: root, style }) => (
        <View {...root} style={[sized(t, { opacity: disabled ? 0.4 : 1, gap: 6, width: '100%' }), style]}>
          {label ? <SliderHead t={t} label={label} value={text} color={fill} /> : null}
          <View style={sized(t, { flexDirection: 'row', alignItems: 'flex-start', gap: 12 })}>
            <View style={sized(t, { flex: 1, gap: 6 })}>
              <Track press={press} style={sized(t, { height: 48 })}>
                {bar(0, a, t.pc, true, false)}
                {bar(a, b, fill, false, false)}
                {bar(b, 100, t.pc, false, true)}
                <MarkTicks t={t} marks={scale.marks} fill={{ from: a, to: b }} middle={24} />
                {handle(0)}
                {handle(1)}
                {drag === 0 || drag === 1 ? (
                  <Bubble t={t} pct={drag ? b : a} bottom={44} h={30} fs={13} px={10} text={format(value[drag])} />
                ) : null}
              </Track>
              <MarkLabels t={t} marks={scale.marks} />
            </View>
            {/* in the middle of the track, whatever stands under it */}
            {readout ? (
              <View style={sized(t, { height: 48, justifyContent: 'center' })}>
                <Text style={sized(t, { ...mono(700), fontSize: 15, color: t.on })}>{text}</Text>
              </View>
            ) : null}
          </View>
        </View>
      )}
    </ControlFrame>
  )
}
