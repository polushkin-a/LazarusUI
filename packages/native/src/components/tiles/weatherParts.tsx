// Pieces of the Weather tile (canon "Block - Tile" isWx): the animated scene, the hour strip / curve, the day rows /
// columns, the loading skeleton. Colours come through `col` — a theme token name (a scene has swapped the values) or a
// literal colour.
import type { WxDay, WxHour, WxScene, WxShape, WxSkBox, WxVM } from '@lazarus-ui/core'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Text, View } from 'react-native'
import Svg, { Circle, Defs, Path, RadialGradient, Stop } from 'react-native-svg'
import { Icon } from '../../icons/Icon'
import { FONT } from '../../theme'

export type Col = (x: string) => string

/** Reduce motion (OS setting): scenes, skeleton and spinner stand still. */
export function useReduceMotion(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled?.()
      .then((v) => live && setOn(v))
      .catch(() => {})
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setOn)
    return () => {
      live = false
      sub?.remove()
    }
  }, [])
  return on
}

/** 0→1 forever over `dur` s, starting `delay` s in (negative = already running, like CSS animation-delay). */
function useLoop(dur: number, delay: number, still: boolean): Animated.Value {
  const D = dur * 1000
  const phase = ((((-delay * 1000) % D) + D) % D) / D
  const v = useRef(new Animated.Value(phase)).current
  useEffect(() => {
    if (still) return
    v.setValue(phase)
    const step = (from: number) =>
      Animated.timing(v, { toValue: 1, duration: (1 - from) * D, easing: Easing.linear, useNativeDriver: true })
    const run = Animated.sequence([
      step(phase),
      Animated.loop(
        Animated.sequence([Animated.timing(v, { toValue: 0, duration: 0, useNativeDriver: true }), step(0)]),
      ),
    ])
    run.start()
    return () => run.stop()
  }, [v, D, phase, still])
  return v
}

function Shape({ s, still }: { s: WxShape; still: boolean }) {
  const a = s.anim
  const v = useLoop(a?.dur ?? 1, a?.delay ?? 0, still || !a)
  const r = s.r ?? Math.max(s.w, s.h) / 2
  const anim =
    a?.kind === 'fall'
      ? { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 760] }) }] }
      : a?.kind === 'snow'
        ? {
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 22] }) },
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, 760] }) },
            ],
          }
        : a?.kind === 'fog'
          ? { transform: [{ translateX: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [-14, 14, -14] }) }] }
          : a?.kind === 'pulse'
            ? { opacity: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 1, 0.45] }) }
            : null
  return (
    <View
      style={{
        position: 'absolute',
        left: s.l,
        top: s.t,
        width: s.w,
        height: s.h,
        transform: [{ rotate: `${s.rot}deg` }],
      }}
    >
      {s.glow ? (
        <Svg width={s.w} height={s.h} style={{ opacity: s.op }}>
          <Defs>
            <RadialGradient id="wxglow" cx="50%" cy="50%" r="50%">
              <Stop offset="0.22" stopColor={s.bg} stopOpacity={1} />
              <Stop offset="0.64" stopColor={s.bg} stopOpacity={0} />
            </RadialGradient>
          </Defs>
          <Circle cx={s.w / 2} cy={s.h / 2} r={s.w / 2} fill="url(#wxglow)" />
        </Svg>
      ) : (
        <Animated.View
          style={[{ width: '100%', height: '100%', borderRadius: r, backgroundColor: s.bg, opacity: s.op }, anim]}
        />
      )}
    </View>
  )
}

/** The sky gradient and its shapes, behind everything; clipped by the tile. */
export function SceneLayer({ scene }: { scene: WxScene }) {
  const still = useReduceMotion()
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, overflow: 'hidden' }}
    >
      <LinearGradient colors={scene.sky} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }} />
      {scene.shapes.map((s, i) => (
        <Shape key={i} s={s} still={still} />
      ))}
    </View>
  )
}

/** A pulsing block (skeleton) — opacity .45 ↔ 1 over 1.6 s. */
function Pulse({ b, bg }: { b: WxSkBox; bg: string }) {
  const still = useReduceMotion()
  const v = useLoop(1.6, -b.delay / 1000, still)
  return (
    <Animated.View
      style={{
        ...(b.flex !== null ? { flex: b.flex } : { flexGrow: 0, flexShrink: 0 }),
        width: b.w === 'auto' ? undefined : b.w,
        height: b.h === 'auto' ? undefined : b.h,
        borderRadius: b.r,
        backgroundColor: bg,
        opacity: still ? 0.7 : v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0.45, 1, 0.45] }),
      }}
    />
  )
}
export function Skeleton({ sk, bg }: { sk: NonNullable<WxVM['sk']>; bg: string }) {
  return (
    <View
      style={{
        position: 'absolute',
        left: 0,
        top: 0,
        right: 0,
        bottom: 0,
        padding: 10,
        flexDirection: sk.dir,
        alignItems: sk.ai,
        gap: sk.gap,
      }}
    >
      {sk.boxes.map((b, i) => (
        <Pulse key={i} b={b} bg={bg} />
      ))}
    </View>
  )
}

/** The refreshing chip's sync glyph, turning once a second. */
export function Spin({ color }: { color: string }) {
  const still = useReduceMotion()
  const v = useLoop(1, 0, still)
  const rotate = v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] })
  return (
    <Animated.View style={{ transform: [{ rotate }] }}>
      <Icon name="sync" size={16} color={color} />
    </Animated.View>
  )
}

const mono = (fs: number, color: string, extra: object = {}) => ({
  fontFamily: FONT.monoBold,
  fontSize: fs,
  fontWeight: '700' as const,
  letterSpacing: -0.05 * fs,
  color,
  ...extra,
})

export function HoursBlock({ h, col }: { h: NonNullable<WxVM['hrs']>; col: Col }) {
  return (
    <View
      style={{
        ...(h.flex !== null ? { flex: h.flex } : { flexGrow: 0, flexShrink: 0 }),
        minWidth: 0,
        minHeight: 0,
        position: 'relative',
        flexDirection: h.dir,
        justifyContent: 'space-between',
        gap: h.gap,
        borderRadius: 16,
        backgroundColor: h.bg ? col(h.bg) : undefined,
        paddingVertical: h.pad[0],
        paddingHorizontal: h.pad[1],
      }}
    >
      {h.curve ? (
        <Svg
          viewBox="0 0 100 40"
          preserveAspectRatio="none"
          width="100%"
          height={h.curve.h}
          style={{ position: 'absolute', left: 0, bottom: h.curve.b }}
        >
          <Path d={h.curve.area} fill={col('pc')} opacity={0.55} />
          <Path
            d={h.curve.line}
            fill="none"
            stroke={col('primary')}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            {...({ vectorEffect: 'non-scaling-stroke' } as object)}
          />
        </Svg>
      ) : null}
      {h.items.map((x, i) => (
        <Hour key={i} x={x} col={col} />
      ))}
    </View>
  )
}

function Hour({ x, col }: { x: WxHour; col: Col }) {
  const row = x.mode === 'row'
  const rain = (
    <Text style={mono(10.5, col('primary'), { opacity: x.rShow ? 1 : 0, width: x.rw, textAlign: 'center' })}>
      {x.r}
    </Text>
  )
  return (
    <View
      style={{
        flex: 1,
        minWidth: 0,
        minHeight: 0,
        position: 'relative',
        flexDirection: x.dir,
        alignItems: 'center',
        justifyContent: x.jc,
        gap: x.gap,
      }}
    >
      <Text
        numberOfLines={1}
        style={mono(x.tfs, col(x.tc), {
          fontWeight: x.tfw === 800 ? '800' : '600',
          letterSpacing: 0,
          width: x.tw,
          textAlign: row ? 'left' : 'center',
        })}
      >
        {x.t}
      </Text>
      <Icon name={x.g} size={x.gfs} color={col(x.gc)} />
      {x.mode === 'ride' ? (
        <>
          <Text
            style={mono(x.vfs, col('on'), {
              position: 'absolute',
              left: 0,
              right: 0,
              bottom: x.tb,
              textAlign: 'center',
            })}
          >
            {x.v}
          </Text>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, alignItems: 'center' }}>{rain}</View>
        </>
      ) : (
        <>
          {x.rHide ? null : rain}
          <Text numberOfLines={1} style={mono(x.vfs, col('on'), { width: x.vw, textAlign: row ? 'right' : 'center' })}>
            {x.v}
          </Text>
        </>
      )}
    </View>
  )
}

const RANGE = (col: Col) => [col('primary'), col('tertiary')] as const

export function DaysBlock({ d, col }: { d: NonNullable<WxVM['days']>; col: Col }) {
  return (
    <View
      style={{ flex: 1, minWidth: 0, minHeight: 0, flexDirection: d.dir, justifyContent: 'space-between', gap: d.gap }}
    >
      {d.items.map((x, i) => (x.col ? <DayCol key={i} x={x} col={col} /> : <DayRow key={i} x={x} col={col} />))}
    </View>
  )
}

function DayRow({ x, col }: { x: WxDay; col: Col }) {
  return (
    <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', alignItems: 'center', gap: x.gap }}>
      <Text
        numberOfLines={1}
        style={{ width: x.lw, fontFamily: FONT.uiBold, fontSize: x.lfs, fontWeight: '700', color: col('on') }}
      >
        {x.d}
      </Text>
      <View style={{ width: x.gw, alignItems: 'center' }}>
        <Icon name={x.g} size={x.gfs ?? 16} color={col(x.gc)} />
        {x.hasR ? <Text style={mono(9.5, col('primary'), { letterSpacing: 0, lineHeight: 11 })}>{x.r}</Text> : null}
      </View>
      <Text style={mono(x.vfs ?? 12, col('onVar'), { width: x.vw, textAlign: 'right' })}>{x.lo}</Text>
      <View style={{ flex: 1, minWidth: 0, height: 6, borderRadius: 3, backgroundColor: col('track') }}>
        <LinearGradient
          colors={RANGE(col)}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={{ position: 'absolute', top: 0, bottom: 0, left: `${x.l}%`, width: `${x.w}%`, borderRadius: 3 }}
        />
        {x.nowX != null ? (
          <View
            style={{
              position: 'absolute',
              top: -4,
              left: `${x.nowX}%`,
              marginLeft: -7,
              width: 14,
              height: 14,
              borderRadius: 7,
              borderWidth: 2,
              borderColor: col('s1'),
              backgroundColor: col('on'),
            }}
          />
        ) : null}
      </View>
      <Text style={mono(x.vfs ?? 12, col('on'), { width: x.vw })}>{x.hi}</Text>
    </View>
  )
}

function DayCol({ x, col }: { x: WxDay; col: Col }) {
  return (
    <View style={{ flex: 1, minWidth: 0, alignItems: 'center', gap: 4 }}>
      <Text
        numberOfLines={1}
        style={{ fontFamily: FONT.uiBold, fontSize: 11, fontWeight: '700', color: col(x.lc ?? 'on') }}
      >
        {x.d}
      </Text>
      <Icon name={x.g} size={20} color={col(x.gc)} />
      <Text style={mono(9.5, col('primary'), { letterSpacing: 0, opacity: x.rShow ? 1 : 0, lineHeight: 10 })}>
        {x.r}
      </Text>
      <Text style={mono(13, col('on'), { lineHeight: 13 })}>{x.hi}</Text>
      <View style={{ flex: 1, minHeight: 14, width: 6, borderRadius: 3, backgroundColor: col('track') }}>
        <LinearGradient
          colors={RANGE(col)}
          start={{ x: 0, y: 1 }}
          end={{ x: 0, y: 0 }}
          style={{ position: 'absolute', left: 0, right: 0, bottom: `${x.l}%`, height: `${x.w}%`, borderRadius: 3 }}
        />
      </View>
      <Text style={mono(13, col('onVar'), { lineHeight: 13 })}>{x.lo}</Text>
    </View>
  )
}
