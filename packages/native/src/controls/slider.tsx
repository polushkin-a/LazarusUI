// RN twin of web/components/slider + fader — Slider (canon §14: two-tone 32 track, 5×48 handle, bubble while
// dragging, 3px tick dots, scale, labelled, `compact` and `inline` (track 16, handle 4×32) forms) and VolumeFader (canon §14 fader: 64 tall, ticks
// every 12.5%, a 3×24 detent at 100%, --warn above 150%, --crit at 0, an --on handle).
import { useState } from 'react'
import { Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { mono, ui, useT, useTrack } from './base'
import { sliderA11y } from './sliderA11y'

/** Two halves of a track that each stop `gap` px short of the handle at `pct` (fill left, rest right). */
function Halves({
  pct,
  gap,
  h,
  top,
  rOut,
  rIn,
  fill,
  rest,
}: {
  pct: number
  gap: number
  h: number | undefined
  top: number | undefined
  rOut: number
  rIn: number
  fill: string
  rest: string
}) {
  const box = { position: 'absolute' as const, top, height: h, bottom: h == null ? 0 : undefined }
  return (
    <>
      <View pointerEvents="none" style={{ ...box, left: 0, width: `${pct}%`, paddingRight: gap }}>
        <View
          style={{
            flex: 1,
            borderTopLeftRadius: rOut,
            borderBottomLeftRadius: rOut,
            borderTopRightRadius: rIn,
            borderBottomRightRadius: rIn,
            backgroundColor: fill,
          }}
        />
      </View>
      <View pointerEvents="none" style={{ ...box, right: 0, left: `${pct}%`, paddingLeft: gap }}>
        <View
          style={{
            flex: 1,
            borderTopLeftRadius: rIn,
            borderBottomLeftRadius: rIn,
            borderTopRightRadius: rOut,
            borderBottomRightRadius: rOut,
            backgroundColor: rest,
          }}
        />
      </View>
    </>
  )
}

/** The value bubble above a dragged handle. */
function Bubble({
  t,
  pct,
  bottom,
  h,
  fs,
  px,
  text,
}: {
  t: Theme
  pct: number
  bottom: number
  h: number
  fs: number
  px: number
  text: string
}) {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: `${pct}%`, bottom, width: 0, alignItems: 'center', overflow: 'visible' }}
    >
      <View
        style={{
          height: h,
          paddingHorizontal: px,
          borderRadius: h / 2,
          backgroundColor: t.on,
          justifyContent: 'center',
        }}
      >
        <Text numberOfLines={1} style={{ ...mono(700), fontSize: fs, color: t.bg }}>
          {text}
        </Text>
      </View>
    </View>
  )
}

export function Slider({
  min,
  max,
  step = 1,
  value,
  display,
  onChange,
  compact,
  inline,
  icon,
  ticks,
  scale,
  label,
  tone,
  w,
  readout,
  disabled,
  t: tp,
}: {
  min: number
  max: number
  step?: number
  value: number
  display: string
  onChange: (v: number) => void
  compact?: boolean
  /** The settings-row form: track 16, handle 4×32, no end dot (canon page sliders). */
  inline?: boolean
  icon?: string
  ticks?: number[]
  scale?: string[]
  label?: string
  /** Fill colour (a Theme colour on RN; a CSS colour on the web). Default --primary. */
  tone?: string
  w?: number
  readout?: boolean
  disabled?: boolean
  t?: Theme
}) {
  const t = useT(tp)
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const c = tone ?? t.primary
  const showReadout = readout ?? (!compact && !label)
  const track = useTrack(min, max, step, disabled ? undefined : onChange, setDrag)
  const off = { opacity: disabled ? 0.4 : 1 }
  const a11y = sliderA11y(label, min, max, step, value, display, disabled ? undefined : onChange)
  const read = (
    <Text
      numberOfLines={1}
      style={{
        ...mono(700),
        fontSize: compact ? 13 : 15,
        minWidth: compact ? 44 : 48,
        textAlign: 'right',
        color: t.on,
      }}
    >
      {display}
    </Text>
  )
  if (compact) {
    return (
      <View
        style={{
          ...off,
          height: 40,
          borderRadius: 20,
          backgroundColor: t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingHorizontal: 14,
          width: w ?? '100%',
        }}
      >
        {icon ? <Icon name={icon} size={19} color={t.onVar} /> : null}
        <View {...track} {...a11y} style={{ flex: 1, height: 32 }}>
          <Halves pct={pct} gap={5} h={8} top={12} rOut={4} rIn={2} fill={t.primary} rest={t.pc} />
          {/* 3×24 at rest; thins and lengthens to 2×28 while dragging */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: drag ? 2 : 4,
              width: drag ? 2 : 3,
              height: drag ? 28 : 24,
              marginLeft: -1.5,
              borderRadius: 2,
              backgroundColor: t.primary,
            }}
          />
          {drag ? <Bubble t={t} pct={pct} bottom={36} h={24} fs={12} px={8} text={display} /> : null}
        </View>
        {read}
      </View>
    )
  }
  if (inline) {
    return (
      <View style={{ ...off, flexDirection: 'row', alignItems: 'center', gap: 12, width: w ?? '100%' }}>
        <View {...track} {...a11y} style={{ flex: 1, height: 40 }}>
          <Halves pct={pct} gap={5} h={16} top={12} rOut={8} rIn={3} fill={c} rest={t.pc} />
          {/* 4×32 at rest; thins and lengthens to 3×36 while dragging */}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: drag ? 2 : 4,
              width: drag ? 3 : 4,
              height: drag ? 36 : 32,
              marginLeft: -2,
              borderRadius: 2,
              backgroundColor: c,
            }}
          />
          {drag ? <Bubble t={t} pct={pct} bottom={36} h={24} fs={12} px={8} text={display} /> : null}
        </View>
        {showReadout ? read : null}
      </View>
    )
  }
  return (
    <View style={{ ...off, gap: 6, width: w ?? '100%' }}>
      {label ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>{label}</Text>
          <Text style={{ ...mono(700), fontSize: 20, letterSpacing: -1, color: c }}>{display}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View {...track} {...a11y} style={{ flex: 1, height: 48, justifyContent: 'center' }}>
          {/* fill (--tone) and rest (--pc) each stop 7px short of the handle, asymmetric 16/6 radii */}
          <Halves pct={pct} gap={7} h={32} top={8} rOut={16} rIn={6} fill={c} rest={t.pc} />
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              right: 10,
              width: 6,
              height: 6,
              borderRadius: 3,
              backgroundColor: t.primary,
            }}
          />
          {/* 3px tick dots: --on-primary over the fill, --on-var past the handle */}
          {ticks?.map((k) => (
            <View
              key={k}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: `${k * 100}%`,
                marginLeft: -1.5,
                width: 3,
                height: 3,
                borderRadius: 1.5,
                backgroundColor: k * 100 < pct ? t.onPrimary : t.onVar,
                opacity: 0.6,
              }}
            />
          ))}
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: `${pct}%`,
              marginLeft: -2.5,
              width: drag ? 3 : 5,
              height: 48,
              borderRadius: 3,
              backgroundColor: c,
            }}
          />
          {drag ? <Bubble t={t} pct={pct} bottom={44} h={30} fs={13} px={10} text={display} /> : null}
        </View>
        {showReadout ? read : null}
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

const TICKS = [12.5, 25, 37.5, 62.5, 75, 87.5]

export function VolumeFader({
  title,
  value,
  min = 0,
  max = 200,
  step = 5,
  defaultLabel = '100 · default',
  readOnly,
  onChange,
  t: tp,
}: {
  /** Title above the track (also the accessible name). */
  title: string
  value: number
  min?: number
  max?: number
  step?: number
  defaultLabel?: string
  readOnly?: boolean
  onChange?: (v: number) => void
  t?: Theme
}) {
  const t = useT(tp)
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const tone = value <= min ? t.crit : value > 150 ? t.warn : t.primary
  const detentPct = max > min ? ((100 - min) / (max - min)) * 100 : 50
  const track = useTrack(min, max, step, readOnly ? undefined : onChange, setDrag)
  const a11y = sliderA11y(title, min, max, step, value, `${value} %`, readOnly ? undefined : onChange)
  // ticks 2×12 at .5; the 100% detent 3×24 at .9 (hidden while the handle sits on it)
  const tick = (at: number, long?: boolean) => (
    <View
      key={`${at}-${long ? 'l' : 's'}`}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${at}%`,
        top: 32 - (long ? 12 : 6),
        marginLeft: long ? -1.5 : -1,
        width: long ? 3 : 2,
        height: long ? 24 : 12,
        borderRadius: 2,
        backgroundColor: at < pct ? t.onPrimary : t.onVar,
        opacity: long ? 0.9 : 0.5,
      }}
    />
  )
  return (
    <View style={{ gap: 8, opacity: readOnly ? 0.45 : 1, alignSelf: 'stretch' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>
          {title}
          {readOnly ? <Text style={{ ...ui(600), fontSize: 12, color: t.onVar }}> · read-only</Text> : null}
        </Text>
        <Text
          style={{
            ...mono(700),
            fontSize: 24,
            letterSpacing: -1.2,
            color: value <= min ? t.crit : value > 150 ? t.warn : t.on,
          }}
        >
          {value}
          <Text style={{ fontSize: 13, letterSpacing: 0, color: t.onVar }}>%</Text>
        </Text>
      </View>
      <View {...track} {...a11y} style={{ height: 64 }}>
        <Halves pct={pct} gap={8} h={undefined} top={0} rOut={22} rIn={8} fill={tone} rest={t.track} />
        {TICKS.map((k) => tick(k))}
        {value !== 100 ? tick(detentPct, true) : null}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: `${pct}%`,
            top: -4,
            bottom: -4,
            width: drag ? 4 : 6,
            marginLeft: drag ? -2 : -3,
            borderRadius: 3,
            backgroundColor: t.on,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['0', defaultLabel, String(max)].map((s, i) => (
          <Text key={s} style={{ ...mono(700), fontSize: 12, color: i === 1 ? t.on : t.onVar }}>
            {s}
          </Text>
        ))}
      </View>
    </View>
  )
}
