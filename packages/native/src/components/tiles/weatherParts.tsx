// Pieces of the Weather tile (canon "Block - Tile" isWx) the sizing engine doesn't draw: the animated scene, the
// loading skeleton, the refreshing spinner.
import type { WxScene, WxShape, WxSkBox, WxVM } from '@lazarus-ui/core'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, View } from 'react-native'
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg'
import { Icon } from '../../icons/Icon'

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
