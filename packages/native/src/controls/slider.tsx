// RN twin of web/components/slider + fader — Slider (canon §14: two-tone 32 track, 5×48 handle, bubble while
// dragging, ticks, scale, labelled and `compact` forms) and VolumeFader (canon §14 fader: 64 tall, ticks every
// 12.5%, a detent at 100%, --warn above 150%, --crit at 0).
import { useState } from 'react'
import { Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { mono, ui, useT, useTrack } from './base'

export function Slider({
  min,
  max,
  step = 1,
  value,
  display,
  onChange,
  compact,
  icon,
  ticks,
  scale,
  label,
  tone,
  w,
  readout,
  t: tp,
}: {
  min: number
  max: number
  step?: number
  value: number
  display: string
  onChange: (v: number) => void
  compact?: boolean
  icon?: string
  ticks?: number[]
  scale?: string[]
  label?: string
  /** Fill colour (a Theme colour on RN; a CSS colour on the web). Default --primary. */
  tone?: string
  w?: number
  readout?: boolean
  t?: Theme
}) {
  const t = useT(tp)
  const [drag, setDrag] = useState(false)
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0
  const c = tone ?? t.primary
  const showReadout = readout ?? (!compact && !label)
  const track = useTrack(min, max, step, onChange, setDrag)
  const read = (
    <Text style={{ ...mono(700), fontSize: 15, minWidth: 48, textAlign: 'right', color: t.on }}>{display}</Text>
  )
  if (compact) {
    return (
      <View
        style={{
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
        <View {...track} style={{ flex: 1, height: 32 }}>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 0, top: 12, height: 8, width: `${pct}%`, paddingRight: 5 }}
          >
            <View
              style={{
                flex: 1,
                borderTopLeftRadius: 4,
                borderBottomLeftRadius: 4,
                borderRadius: 2,
                backgroundColor: t.primary,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', right: 0, top: 12, height: 8, left: `${pct}%`, paddingLeft: 5 }}
          >
            <View
              style={{
                flex: 1,
                borderRadius: 2,
                borderTopRightRadius: 4,
                borderBottomRightRadius: 4,
                backgroundColor: t.pc,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: `${pct}%`,
              top: 4,
              width: 3,
              height: 24,
              marginLeft: -1.5,
              borderRadius: 2,
              backgroundColor: t.primary,
            }}
          />
        </View>
        {read}
      </View>
    )
  }
  return (
    <View style={{ gap: 6, width: w ?? '100%' }}>
      {label ? (
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <Text style={{ ...ui(600), fontSize: 13.5, color: t.on }}>{label}</Text>
          <Text style={{ ...mono(700), fontSize: 20, letterSpacing: -1, color: c }}>{display}</Text>
        </View>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View {...track} style={{ flex: 1, height: 48, justifyContent: 'center' }}>
          {/* fill (--tone) and rest (--pc) each stop 7px short of the handle, asymmetric 16/6 radii */}
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: 0, width: `${pct}%`, height: 32, paddingRight: 7 }}
          >
            <View
              style={{
                flex: 1,
                borderTopLeftRadius: 16,
                borderBottomLeftRadius: 16,
                borderTopRightRadius: 6,
                borderBottomRightRadius: 6,
                backgroundColor: c,
              }}
            />
          </View>
          <View
            pointerEvents="none"
            style={{ position: 'absolute', right: 0, left: `${pct}%`, height: 32, paddingLeft: 7 }}
          >
            <View
              style={{
                flex: 1,
                borderTopLeftRadius: 6,
                borderBottomLeftRadius: 6,
                borderTopRightRadius: 16,
                borderBottomRightRadius: 16,
                backgroundColor: t.pc,
              }}
            />
          </View>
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
          {ticks?.map((k) => (
            <View
              key={k}
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: `${k * 100}%`,
                marginLeft: -2.5,
                width: 5,
                height: 5,
                borderRadius: 2.5,
                backgroundColor: t.onVar,
                opacity: 0.5,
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
          {drag ? (
            <View
              pointerEvents="none"
              style={{
                position: 'absolute',
                left: `${pct}%`,
                bottom: 44,
                width: 0,
                alignItems: 'center',
                overflow: 'visible',
              }}
            >
              <View
                style={{
                  height: 30,
                  paddingHorizontal: 10,
                  borderRadius: 15,
                  backgroundColor: t.on,
                  justifyContent: 'center',
                  minWidth: 40,
                }}
              >
                <Text numberOfLines={1} style={{ ...mono(700), fontSize: 13, color: t.bg, textAlign: 'center' }}>
                  {display}
                </Text>
              </View>
            </View>
          ) : null}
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
  name,
  value,
  min = 0,
  max = 200,
  step = 5,
  defaultLabel = '100 · default',
  readOnly,
  onChange,
  t: tp,
}: {
  name: string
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
  const tick = (at: number, long?: boolean) => (
    <View
      key={`${at}-${long ? 'l' : 's'}`}
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: `${at}%`,
        top: 32 - (long ? 10 : 6),
        marginLeft: -1,
        width: 2,
        height: long ? 20 : 12,
        borderRadius: 2,
        backgroundColor: at < pct ? t.onPrimary : t.onVar,
        opacity: 0.5,
      }}
    />
  )
  return (
    <View style={{ gap: 6, opacity: readOnly ? 0.55 : 1, alignSelf: 'stretch' }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ ...ui(700), fontSize: 15, color: t.on }}>
          {name}
          {readOnly ? <Text style={{ ...ui(500), fontSize: 12, color: t.onVar }}> · read-only</Text> : null}
        </Text>
        <Text
          style={{
            ...mono(700),
            fontSize: 22,
            letterSpacing: -1.1,
            color: value <= min ? t.crit : value > 150 ? t.warn : t.on,
          }}
        >
          {value}
          <Text style={{ fontSize: 11, letterSpacing: 0 }}>%</Text>
        </Text>
      </View>
      <View {...track} style={{ height: 64 }}>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${pct}%`, paddingRight: 8 }}
        >
          <View
            style={{
              flex: 1,
              borderTopLeftRadius: 22,
              borderBottomLeftRadius: 22,
              borderTopRightRadius: 8,
              borderBottomRightRadius: 8,
              backgroundColor: tone,
            }}
          />
        </View>
        <View
          pointerEvents="none"
          style={{ position: 'absolute', right: 0, top: 0, bottom: 0, left: `${pct}%`, paddingLeft: 8 }}
        >
          <View
            style={{
              flex: 1,
              borderTopLeftRadius: 8,
              borderBottomLeftRadius: 8,
              borderTopRightRadius: 22,
              borderBottomRightRadius: 22,
              backgroundColor: t.track,
            }}
          />
        </View>
        {TICKS.map((k) => tick(k))}
        {tick(detentPct, true)}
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
            backgroundColor: '#fff',
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 1 },
            shadowOpacity: 0.3,
            shadowRadius: 1.5,
            elevation: 2,
          }}
        />
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {['0', defaultLabel, String(max)].map((s) => (
          <Text key={s} style={{ ...mono(400), fontSize: 11, color: t.onVar }}>
            {s}
          </Text>
        ))}
      </View>
    </View>
  )
}
