// RN twin of the web feedback components — Badge, StatusDot, Progress, Skeleton, WaveProgress,
// Loader. The DOM's CSS keyframes become Animated loops.
import { useLabels } from '@vessel-ui/core/react'
import { useMemo, useState } from 'react'
import { Animated, type DimensionValue, Easing, StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import type { Theme } from '@vessel-ui/core'
import { LOADER_SHAPES, morphPath, percent, wavePath } from '@vessel-ui/core/internal'
import { Icon, type IconSource } from '../icons/Icon'
import { ariaValue, isRtl, mono, ui, useT, rad, px, sized } from './base'
import { useLoop } from './motion'
import { type Tone, tones } from './tones'
import { boxStyle, handleProps, splitBox, type StyleProps } from '../system'

export type { Tone } from './tones'

/** Badge: a count/label pill — `compact` is the 20px mono count, else a 24px chip with an optional icon. */
export function Badge({
  children,
  tone = 'neutral',
  icon,
  compact,
  mono: isMono,
  color,
  textColor,
  t: tp,
  ...box
}: {
  children: React.ReactNode
  tone?: Tone
  icon?: IconSource
  compact?: boolean
  mono?: boolean
  /** Background and text colour over those of `tone`. */
  color?: string
  textColor?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const c = { bg: color ?? tones(t)[tone].bg, fg: textColor ?? tones(t)[tone].fg }
  // The row wrapper keeps the pill content-sized in a column parent and centred in a row (inline-flex on the DOM). It
  // takes what places the badge; the pill fills it and takes the rest.
  const { place, paint } = splitBox(box)
  const wide = place.width || place.minWidth || place.flex || place.flexGrow || place.flexBasis
  const shrink = wide || place.maxWidth || place.flexShrink ? 1 : 0
  return (
    <View {...handleProps(box)} style={[{ flexDirection: 'row' }, place]}>
      <View
        style={[
          sized(t, {
            flexGrow: wide ? 1 : 0,
            flexShrink: shrink,
            minHeight: place.height == null && place.minHeight == null ? (compact ? 20 : 24) : undefined,
            paddingHorizontal: compact || isMono ? 10 : 9,
            borderRadius: rad(t, compact ? 10 : 12),
            backgroundColor: c.bg,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 5,
          }),
          paint,
        ]}
      >
        {icon ? <Icon name={icon} filled size={px(t, 14)} color={c.fg} /> : null}
        <Text
          numberOfLines={1}
          style={sized(t, { ...(isMono ? mono(700) : ui(700)), fontSize: 12, color: c.fg, flexShrink: shrink })}
        >
          {children}
        </Text>
      </View>
    </View>
  )
}

const BREATH = { native: true, easing: Easing.inOut(Easing.ease) }

/** Status dot: a coloured dot with a soft ring + label. */
export function StatusDot({
  tone = 'ok',
  color,
  pulse = false,
  children,
  t: tp,
  ...box
}: {
  tone?: 'ok' | 'warn' | 'crit'
  /** The dot's colour over that of `tone`; its ring is the same colour, faint. */
  color?: string
  /** Breathe (a live / connecting state). */
  pulse?: boolean
  children?: React.ReactNode
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const c = { ok: [t.ok, t.okC], warn: [t.warn, t.warnC], crit: [t.crit, t.critC] }[tone]
  // still, the dot is at its brightest
  const breath = useLoop(800, pulse, true, 1, BREATH)
  return (
    <View
      {...handleProps(box)}
      style={[sized(t, { flexDirection: 'row', alignItems: 'center', gap: 7 }), boxStyle(box)]}
    >
      <Animated.View
        style={sized(t, {
          width: 14,
          height: 14,
          alignItems: 'center',
          justifyContent: 'center',
          margin: -3,
          opacity: pulse ? breath.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }) : 1,
        })}
      >
        <View
          style={sized(t, {
            position: 'absolute',
            width: 14,
            height: 14,
            borderRadius: 7,
            backgroundColor: color ?? c[1],
            opacity: color ? 0.25 : 1,
          })}
        />
        <View style={sized(t, { width: 8, height: 8, borderRadius: 4, backgroundColor: color ?? c[0] })} />
      </Animated.View>
      {children != null ? <Text style={sized(t, { ...ui(600), fontSize: 13, color: t.on })}>{children}</Text> : null}
    </View>
  )
}

/** Progress: a determinate bar, or an indeterminate sweep when `value` is omitted. */
export function Progress({
  value,
  width: own,
  thickness,
  color,
  'aria-label': name,
  t: tp,
  ...box
}: {
  /** 0–1. Leave it out for an indeterminate bar. */
  value?: number
  /** Default 240. */
  width?: DimensionValue
  /** Height of the track. Default 6. */
  thickness?: number
  /** The bar's colour. Default `t.primary`. */
  color?: string
  /** Names it for screen readers. Default: `labels.progress.name` of the VesselProvider. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('progress')
  const t = useT(tp)
  const width = own ?? px(t, 240)
  const pct = percent(value)
  const fill = color ?? t.primary
  // standing still, the bar sits at the start of the track, as on the web
  const v = useLoop(1300, pct === undefined, false, 35 / 135, { native: true })
  // The sweep is a transform, in points: of the track's real width.
  const [track, setTrack] = useState(typeof width === 'number' ? width : 0)
  const dir = isRtl() ? -1 : 1
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={name ?? labels.name}
      aria-busy={pct === undefined}
      {...ariaValue(pct === undefined ? undefined : { min: 0, max: 100, now: Math.round(pct) })}
      onLayout={(e) => setTrack(e.nativeEvent.layout.width)}
      {...handleProps(box)}
      style={[
        {
          width,
          maxWidth: '100%',
          height: thickness ?? px(t, 6),
          borderRadius: px(t, rad(t, 3)),
          backgroundColor: t.track,
          overflow: 'hidden',
        },
        boxStyle(box),
      ]}
    >
      {pct === undefined ? (
        <Animated.View
          style={sized(t, {
            position: 'absolute',
            top: 0,
            bottom: 0,
            start: 0,
            width: '35%',
            borderRadius: rad(t, 3),
            backgroundColor: fill,
            transform: [
              { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [-0.35 * track * dir, track * dir] }) },
            ],
          })}
        />
      ) : (
        <View
          style={sized(t, {
            height: '100%',
            width: `${pct}%`,
            borderRadius: rad(t, 3),
            backgroundColor: fill,
          })}
        />
      )}
    </View>
  )
}

/** Skeleton: a placeholder block that shimmers --vsl-s2 ↔ --vsl-s3. */
export function Skeleton({
  width = '100%',
  height,
  radius,
  t: tp,
  ...box
}: {
  /** Default `100%`. */
  width?: DimensionValue
  /** Default 16. */
  height?: DimensionValue
  /** Default 8 (times the `radiusScale` of the VesselProvider). */
  radius?: number
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const own = boxStyle(box)
  // A colour of the caller's stands still.
  const shimmer = own.backgroundColor === undefined
  const v = useLoop(650, shimmer, true, 0, { native: true })
  return (
    <View
      {...handleProps(box)}
      style={[
        {
          width,
          height: height ?? px(t, 16),
          borderRadius: radius ?? px(t, rad(t, 8)),
          backgroundColor: t.s2,
          overflow: 'hidden',
        },
        own,
      ]}
    >
      {shimmer ? <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: t.s3, opacity: v }]} /> : null}
    </View>
  )
}

const PERIOD = 28
const WAVELEN = 476
const WAVE = wavePath(WAVELEN)
/** The line drawn for a `width`-wide bar: one period longer than the bar (it slides a period), in whole periods. */
const waveFor = (width: number) => {
  const len = Math.max(WAVELEN, Math.ceil((width + PERIOD) / PERIOD) * PERIOD)
  return { len, d: len === WAVELEN ? WAVE : wavePath(len) }
}

/** A flowing wave line (28px period) — used while streaming. `color` is a Theme colour (default --vsl-primary). */
export function WaveProgress({
  width: own,
  color,
  'aria-label': name,
  t: tp,
  ...box
}: {
  /** Default 150. */
  width?: DimensionValue
  color?: string
  /** Names it for screen readers. Default: `labels.loader.name` of the VesselProvider. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('loader')
  const t = useT(tp)
  const width = own ?? px(t, 150)
  const v = useLoop(1400, true, false, 0, { native: true })
  const unit = px(t, 1)
  // the line is drawn to the bar's real width, which `flex` or a percentage decides
  const [w, setW] = useState(typeof width === 'number' ? width : 0)
  const wave = useMemo(() => waveFor(w / unit), [w, unit])
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={name ?? labels.name}
      aria-busy
      onLayout={(e) => setW(e.nativeEvent.layout.width)}
      {...handleProps(box)}
      style={[
        { width, maxWidth: '100%', height: 10 * unit, borderRadius: rad(t, 999), overflow: 'hidden' },
        boxStyle(box),
      ]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -PERIOD * unit] }) }],
        }}
      >
        <Svg width={wave.len * unit} height={10 * unit} viewBox={`0 0 ${wave.len} 10`}>
          <Path
            d={wave.d}
            fill="none"
            stroke={color ?? t.primary}
            strokeWidth={3}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </Animated.View>
    </View>
  )
}

// Loader shapes (core `morphPath`): same commands each, so Animated blends their numbers into a morph.
const SHAPES = LOADER_SHAPES.map((s) => morphPath(s))
const LOOP = [...SHAPES, ...SHAPES.slice(0, 1)] // back to the first
const AnimatedPath = Animated.createAnimatedComponent(Path)
// the web's cubic-bezier(.65, 0, .35, 1) on each third of the loop
const EASE = Easing.bezier(0.65, 0, 0.35, 1)
const SPIN = {
  native: true,
  easing: (x: number) => (Math.min(2, Math.floor(x * 3)) + EASE(x * 3 - Math.min(2, Math.floor(x * 3)))) / 3,
}

/** Loader — a shape that spins and morphs circle → diamond → star → circle; `container` sits it on a --vsl-pc tile. */
export function Loader({
  container,
  size = container ? 26 : 20,
  color,
  'aria-label': name,
  t: tp,
  ...box
}: {
  /** Shape size. Default 20, or 26 on the tile. */
  size?: number
  container?: boolean
  /** Default `t.primary`. */
  color?: string
  /** Names it for screen readers. Default: `labels.loader.name` of the VesselProvider. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('loader')
  const t = useT(tp)
  // reduced motion: a still circle
  const v = useLoop(2400)
  // The turning goes on while the app is busy; the outline can't, it is no transform.
  const turn = useLoop(2400, true, false, 0, SPIN)
  // one third of the loop per morph, eased like the web's spline keyTimes
  const thirds = { inputRange: [0, 1 / 3, 2 / 3, 1], easing: EASE }
  const d = v.interpolate({ ...thirds, outputRange: LOOP })
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '450deg'] })
  const shape = (s: number) => (
    <Animated.View style={{ width: s, height: s, transform: [{ rotate }] }}>
      <Svg width={s} height={s} viewBox="0 0 100 100">
        <AnimatedPath d={d} fill={color ?? t.primary} />
      </Svg>
    </Animated.View>
  )
  if (container) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={name ?? labels.name}
        aria-busy
        {...handleProps(box)}
        style={[
          sized(t, {
            width: 44,
            height: 44,
            borderRadius: rad(t, 14),
            backgroundColor: t.pc,
            alignItems: 'center',
            justifyContent: 'center',
          }),
          boxStyle(box),
        ]}
      >
        {shape(px(t, size))}
      </View>
    )
  }
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={name ?? labels.name}
      aria-busy
      {...handleProps(box)}
      style={boxStyle(box)}
    >
      {shape(px(t, size))}
    </View>
  )
}
