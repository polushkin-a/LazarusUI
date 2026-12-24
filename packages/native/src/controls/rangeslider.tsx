// RN twin of web/components/rangeslider — RangeSlider.
import { useControlled, useLabels } from '@vessel-ui/core/react'
import { useRef, useState } from 'react'
import { Text, View } from 'react-native'
import type { RangeValue, Theme, LabelsOf } from '@vessel-ui/core'
import { endLimits, moveEnd, nearestEnd } from '@vessel-ui/core/internal'
import { mono, NO_SELECT, ui, useT, useTrack, rad } from './base'
import { sliderA11y } from './sliderA11y'
import { Bubble } from './sliderBubble'
import { boxStyle, handleProps, type StyleProps } from '../system'

/**
 * RangeSlider: a Slider with two handles, for a price or a period. A handle stops at the other one (or `minGap` before
 * it); a press on the track moves the nearer handle.
 */
export function RangeSlider({
  min = 0,
  max = 100,
  step = 1,
  minGap = 0,
  value: valueProp,
  defaultValue,
  onChange,
  format = String,
  label,
  'aria-label': ariaLabel,
  scale,
  color,
  readout = !label,
  disabled,
  labels: own,
  t: tp,
  ...box
}: {
  min?: number
  max?: number
  step?: number
  /** Least distance between the handles. Default 0. */
  minGap?: number
  /** Controlled ends, the lower one first; leave out (with `defaultValue`) for an uncontrolled slider. */
  value?: RangeValue
  /** Default `[min, max]`. */
  defaultValue?: RangeValue
  onChange?: (v: RangeValue) => void
  /** Turns an end into text (bubble, read-out, screen readers). Default `String`. */
  format?: (v: number) => string
  /** A title row above with the range on the right. */
  label?: string
  /** Names the slider without a visible title. */
  'aria-label'?: string
  /** Labels under the track, spread evenly. */
  scale?: string[]
  /** Fill colour. Default primary. */
  color?: string
  /** Show the range to the right of the track. Default: when there is no `label`. */
  readout?: boolean
  disabled?: boolean
  /** Accessible names of the handles, said after the slider's own. Default `Minimum` and `Maximum`. */
  labels?: LabelsOf<'rangeSlider'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('rangeSlider', own)
  const t = useT(tp)
  const [value, setValue] = useControlled<RangeValue>(valueProp, defaultValue ?? [min, max], onChange)
  const [drag, setDrag] = useState(false)
  // The end being dragged; none while both are at one spot and the first move has yet to pick one.
  const [end, setEnd] = useState<0 | 1 | null>(null)
  const held = useRef<0 | 1 | null>(null)
  const fill = color ?? t.primary
  const pct = (v: number) => (max > min ? ((v - min) / (max - min)) * 100 : 0)
  const a = pct(value[0])
  const b = pct(value[1])
  const text = `${format(value[0])} – ${format(value[1])}`
  const move = (i: 0 | 1, v: number) => {
    const next = moveEnd(value, i, v, { min, max, step, gap: minGap })
    if (next[0] !== value[0] || next[1] !== value[1]) setValue(next)
  }
  const track = useTrack(
    min,
    max,
    step,
    disabled
      ? undefined
      : (v) => {
          held.current ??= nearestEnd(value, v)
          setEnd(held.current)
          if (held.current !== null) move(held.current, v)
        },
    (on) => {
      setDrag(on)
      held.current = null
      setEnd(null)
    },
  )
  const bar = (left: number, right: number, color: string, first: boolean, last: boolean) => (
    <View
      style={{
        pointerEvents: 'none',
        position: 'absolute',
        top: 8,
        height: 32,
        left: `${left}%`,
        right: `${100 - right}%`,
        paddingLeft: first ? 0 : 7,
        paddingRight: last ? 0 : 7,
      }}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: color,
          borderTopLeftRadius: rad(t, first ? 16 : 6),
          borderBottomLeftRadius: rad(t, first ? 16 : 6),
          borderTopRightRadius: rad(t, last ? 16 : 6),
          borderBottomRightRadius: rad(t, last ? 16 : 6),
        }}
      />
    </View>
  )
  const handle = (i: 0 | 1) => {
    const own = i ? labels.max : labels.min
    const name = [ariaLabel ?? label, own].filter(Boolean).join(', ')
    const [lo, hi] = endLimits(value, i, { min, max, gap: minGap })
    return (
      <View
        {...sliderA11y(name, lo, hi, step, value[i], format(value[i]), disabled ? undefined : (v) => move(i, v))}
        // Wider than it looks, for the frame a screen reader draws around it.
        style={{
          pointerEvents: 'none',
          position: 'absolute',
          left: `${i ? b : a}%`,
          top: 0,
          bottom: 0,
          width: 24,
          marginLeft: -12,
          alignItems: 'center',
        }}
      >
        <View
          style={{ width: drag && end === i ? 3 : 5, height: 48, borderRadius: rad(t, 3), backgroundColor: fill }}
        />
      </View>
    )
  }
  return (
    <View {...handleProps(box)} style={[{ opacity: disabled ? 0.4 : 1, gap: 6, width: '100%' }, boxStyle(box)]}>
      {label ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 12 }}>
          <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>{label}</Text>
          <Text style={{ ...mono(700), fontSize: 20, letterSpacing: -1, color: fill }}>{text}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View {...track} style={{ ...NO_SELECT, flex: 1, height: 48 }}>
          {bar(0, a, t.pc, true, false)}
          {bar(a, b, fill, false, false)}
          {bar(b, 100, t.pc, false, true)}
          {handle(0)}
          {handle(1)}
          {drag && end !== null ? (
            <Bubble t={t} pct={end ? b : a} bottom={44} h={30} fs={13} px={10} text={format(value[end])} />
          ) : null}
        </View>
        {readout ? <Text style={{ ...mono(700), fontSize: 15, color: t.on }}>{text}</Text> : null}
      </View>
      {scale ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
          {scale.map((s, i) => (
            <Text key={`${s}-${i}`} style={{ ...mono(400), fontSize: 11, color: t.onVar }}>
              {s}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  )
}
