// RN twin of web/components/feedback + recorder — Badge, StatusDot, Toast, Tooltip, Progress, Skeleton,
// WaveProgress, Loader, CsvRecorder (canon: Ref - Components §20–§24). The DOM's CSS keyframes become Animated loops.
import { useEffect, useMemo, useRef, useState } from 'react'
import { Animated, Easing, Pressable, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { clamp, LOADER_SHAPES, morphPath, type Theme, wavePath } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { a11yProps, ariaValue, mono, pstate, Squish, ui, useLoop, useReducedMotion, useT } from './base'

export type Tone = 'pc' | 'primary' | 'alert' | 'ok' | 'warn' | 'crit' | 'tertiary' | 'neutral'
const tones = (t: Theme): Record<Tone, { bg: string; fg: string }> => ({
  pc: { bg: t.pc, fg: t.onPc },
  primary: { bg: t.primary, fg: t.onPrimary },
  alert: { bg: t.crit, fg: t.onStatus },
  ok: { bg: t.okC, fg: t.ok },
  warn: { bg: t.warnC, fg: t.warn },
  crit: { bg: t.critC, fg: t.crit },
  tertiary: { bg: t.tc, fg: t.onTc },
  neutral: { bg: t.s3, fg: t.onVar },
})

/** Badge: a count/label pill — `compact` is the 20px mono count, else a 24px chip with an optional icon. */
export function Badge({
  children,
  tone = 'neutral',
  icon,
  compact,
  mono: isMono,
  t: tp,
}: {
  children: React.ReactNode
  tone?: Tone
  icon?: string
  compact?: boolean
  mono?: boolean
  t?: Theme
}) {
  const t = useT(tp)
  const c = tones(t)[tone]
  // The row wrapper keeps the pill content-sized in a column parent and centred in a row (inline-flex on the DOM).
  return (
    <View style={{ flexDirection: 'row' }}>
      <View
        style={{
          height: compact ? 20 : 24,
          paddingHorizontal: compact ? 10 : 9,
          borderRadius: compact ? 10 : 12,
          backgroundColor: c.bg,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 5,
        }}
      >
        {icon ? <Icon name={icon} size={14} color={c.fg} /> : null}
        <Text numberOfLines={1} style={{ ...(isMono ? mono(700) : ui(700)), fontSize: 12, color: c.fg }}>
          {children}
        </Text>
      </View>
    </View>
  )
}

/** Status dot: a coloured dot with a soft ring + label. */
export function StatusDot({
  tone = 'ok',
  children,
  t: tp,
}: {
  tone?: 'ok' | 'warn' | 'crit'
  children?: React.ReactNode
  t?: Theme
}) {
  const t = useT(tp)
  const c = { ok: [t.ok, t.okC], warn: [t.warn, t.warnC], crit: [t.crit, t.critC] }[tone]
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 7 }}>
      <View
        style={{
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: c[1],
          alignItems: 'center',
          justifyContent: 'center',
          margin: -3,
        }}
      >
        <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: c[0] }} />
      </View>
      {children != null ? <Text style={{ ...ui(600), fontSize: 13, color: t.on }}>{children}</Text> : null}
    </View>
  )
}

type ToastLevel = 'info' | 'ok' | 'warn' | 'crit'

/** Toast: an --s3 card bordered by level, icon chip, title + text, close, and a progress bar (auto = 5 s drain). */
export function Toast({
  level = 'info',
  title,
  text,
  progress = 1,
  auto,
  duration = 5,
  action,
  onClose,
  closeLabel = 'Dismiss',
  t: tp,
}: {
  level?: ToastLevel
  title: string
  text?: string
  progress?: number
  auto?: boolean
  duration?: number
  action?: { label: string; onClick: () => void }
  onClose?: () => void
  /** The close button's accessible name. */
  closeLabel?: string
  t?: Theme
}) {
  const t = useT(tp)
  const l = {
    info: { ring: t.primary, chipBg: t.pc, chipFg: t.onPc, icon: 'info' },
    ok: { ring: t.ok, chipBg: t.okC, chipFg: t.ok, icon: 'check_circle' },
    warn: { ring: t.warn, chipBg: t.warnC, chipFg: t.warn, icon: 'warning' },
    crit: { ring: t.crit, chipBg: t.critC, chipFg: t.crit, icon: 'error' },
  }[level]
  const drain = useRef(new Animated.Value(1)).current
  useEffect(() => {
    if (!auto) return
    drain.setValue(1)
    const a = Animated.timing(drain, { toValue: 0, duration: duration * 1000, useNativeDriver: false })
    a.start()
    return () => a.stop()
  }, [auto, duration, drain])
  const width = auto
    ? drain.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] })
    : (`${clamp(progress * 100, 0, 100)}%` as const)
  return (
    <View
      accessibilityRole={level === 'crit' ? 'alert' : undefined}
      accessibilityLiveRegion={level === 'crit' ? 'assertive' : 'polite'}
      style={{
        width: 340,
        maxWidth: '100%',
        borderRadius: 20,
        backgroundColor: t.s3,
        borderWidth: 1.5,
        borderColor: l.ring,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.22,
        shadowRadius: 16,
        elevation: 8,
      }}
    >
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          paddingTop: 12,
          paddingRight: 8,
          paddingBottom: 10,
          paddingLeft: 12,
        }}
      >
        <View
          style={{
            width: 34,
            height: 34,
            borderRadius: 12,
            backgroundColor: l.chipBg,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={l.icon} size={20} color={l.chipFg} />
        </View>
        <View style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
          <Text style={{ ...ui(700), fontSize: 14.5, letterSpacing: -0.15, color: t.on }}>{title}</Text>
          {text ? (
            <Text style={{ ...ui(400), fontSize: 12.5, lineHeight: 17.5, color: t.onVar, marginTop: 2 }}>{text}</Text>
          ) : null}
        </View>
        {action ? (
          <Pressable
            {...a11yProps()}
            onPress={action.onClick}
            style={(s) => ({
              height: 30,
              alignSelf: 'center',
              paddingHorizontal: 10,
              borderRadius: 15,
              justifyContent: 'center',
              backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
            })}
          >
            <Text style={{ ...ui(700), fontSize: 13, color: t.primary }}>{action.label}</Text>
          </Pressable>
        ) : null}
        <Pressable
          {...a11yProps({ label: closeLabel })}
          onPress={onClose}
          style={(s) => ({
            width: 30,
            height: 30,
            borderRadius: 15,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
          })}
        >
          {(s) => <Icon name="close" size={18} color={pstate(s).hovered ? t.on : t.onVar} />}
        </Pressable>
      </View>
      <View
        style={{
          height: 3,
          marginHorizontal: 14,
          marginBottom: 10,
          borderRadius: 2,
          backgroundColor: t.track,
          overflow: 'hidden',
        }}
      >
        <Animated.View style={{ height: 3, width, borderRadius: 2, backgroundColor: l.ring }} />
      </View>
    </View>
  )
}

/** Tooltip: a hint bubble with an optional shortcut keycap — on hover (web) or long-press (touch). */
export function Tooltip({
  label,
  shortcut,
  children,
  t: tp,
}: {
  label: string
  shortcut?: string
  children: React.ReactNode
  t?: Theme
}) {
  const t = useT(tp)
  const [show, setShow] = useState(false)
  return (
    // Not an accessibility element itself, so the child keeps its own name and role; the bubble is a visual hint.
    <Pressable
      accessible={false}
      onHoverIn={() => setShow(true)}
      onHoverOut={() => setShow(false)}
      onLongPress={() => setShow(true)}
      onPressOut={() => setShow(false)}
      style={{ alignSelf: 'flex-start' }}
    >
      {show ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: '50%', bottom: '100%', width: 0, alignItems: 'center', zIndex: 20 }}
        >
          <View
            style={{
              height: 30,
              paddingHorizontal: 10,
              borderRadius: 10,
              backgroundColor: t.s3,
              borderWidth: 1,
              borderColor: t.outline,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 6,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 10,
              elevation: 6,
            }}
          >
            <Text numberOfLines={1} style={{ ...ui(600), fontSize: 12.5, color: t.on }}>
              {label}
            </Text>
            {shortcut ? (
              <Text style={{ ...mono(400), fontSize: 11, color: t.onVar, marginLeft: 8 }}>{shortcut}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {children}
    </Pressable>
  )
}

/** Progress: a determinate bar, or an indeterminate sweep when `value` is omitted. */
export function Progress({
  value,
  width = 240,
  label = 'Progress',
  t: tp,
}: {
  value?: number
  width?: number
  /** Accessible name. */
  label?: string
  t?: Theme
}) {
  const t = useT(tp)
  const v = useLoop(1300, value == null)
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-busy={value == null}
      {...ariaValue(value == null ? undefined : { min: 0, max: 100, now: Math.round(value * 100) })}
      style={{ width, maxWidth: '100%', height: 6, borderRadius: 3, backgroundColor: t.track, overflow: 'hidden' }}
    >
      {value == null ? (
        <Animated.View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            width: '35%',
            borderRadius: 3,
            backgroundColor: t.primary,
            left: v.interpolate({ inputRange: [0, 1], outputRange: ['-35%', '100%'] }),
          }}
        />
      ) : (
        <View
          style={{
            height: '100%',
            width: `${clamp(value * 100, 0, 100)}%`,
            borderRadius: 3,
            backgroundColor: t.primary,
          }}
        />
      )}
    </View>
  )
}

/** Skeleton: a placeholder block that shimmers --s2 ↔ --s3. */
export function Skeleton({
  width = '100%',
  height = 16,
  radius = 8,
  t: tp,
}: {
  width?: string
  height?: number
  radius?: number
  t?: Theme
}) {
  const t = useT(tp)
  const v = useLoop(650, true, true)
  return (
    <Animated.View
      style={{
        width: width as `${number}%`,
        height,
        borderRadius: radius,
        backgroundColor: v.interpolate({ inputRange: [0, 1], outputRange: [t.s2, t.s3] }),
      }}
    />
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

/** A flowing wave line (28px period) — used while streaming. `color` is a Theme colour (default --primary). */
export function WaveProgress({
  width = 150,
  color,
  label = 'Loading',
  t: tp,
}: {
  width?: number
  color?: string
  /** Accessible name. */
  label?: string
  t?: Theme
}) {
  const t = useT(tp)
  const v = useLoop(1400)
  const wave = useMemo(() => waveFor(width), [width])
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      aria-busy
      style={{ width, maxWidth: '100%', height: 10, borderRadius: 999, overflow: 'hidden' }}
    >
      <Animated.View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -PERIOD] }) }],
        }}
      >
        <Svg width={wave.len} height={10} viewBox={`0 0 ${wave.len} 10`}>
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
const AnimatedPath = Animated.createAnimatedComponent(Path)
// the web's cubic-bezier(.65, 0, .35, 1) on each third of the loop
const EASE = Easing.bezier(0.65, 0, 0.35, 1)

/** Loader — a shape that spins and morphs circle → diamond → star → circle; `container` sits it on a --pc tile. */
export function Loader({
  size = 20,
  container,
  label = 'Loading',
  t: tp,
}: {
  size?: number
  container?: boolean
  /** Accessible name. */
  label?: string
  t?: Theme
}) {
  const t = useT(tp)
  // reduced motion: no loop, so a still circle
  const v = useLoop(2400, !useReducedMotion())
  // one third of the loop per morph, eased like the web's spline keyTimes
  const thirds = { inputRange: [0, 1 / 3, 2 / 3, 1], easing: EASE }
  const d = v.interpolate({ ...thirds, outputRange: [...SHAPES, SHAPES[0]] })
  const rotate = v.interpolate({ ...thirds, outputRange: ['0deg', '150deg', '300deg', '450deg'] })
  const shape = (s: number, c: string) => (
    <Animated.View style={{ width: s, height: s, transform: [{ rotate }] }}>
      <Svg width={s} height={s} viewBox="0 0 100 100">
        <AnimatedPath d={d} fill={c} />
      </Svg>
    </Animated.View>
  )
  if (container) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={label}
        aria-busy
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: t.pc,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {shape(size, t.onPc)}
      </View>
    )
  }
  return (
    <View accessibilityRole="progressbar" accessibilityLabel={label} aria-busy>
      {shape(size, t.primary)}
    </View>
  )
}

/** A log-recording card: while recording it turns --crit-c, shows a timer + a moving wave, and the button squares off
 * into "Stop & save". Self-managed by default; pass `recording` + `onChange` to drive it from real logging state. */
export interface CsvResult {
  ok: boolean
  title: string
  detail: string
}

export function CsvRecorder({
  recording,
  onChange,
  result,
  disabled,
  title = 'CSV log',
  badge,
  sub,
  labels = {},
  t: tp,
}: {
  recording?: boolean
  /** Fires with the new state when the button starts or stops the recording. */
  onChange?: (recording: boolean) => void
  result?: CsvResult
  disabled?: boolean
  title?: string
  /** A status chip beside the title (`Working`). */
  badge?: string
  sub?: string
  /** Button texts (i18n), as on the DOM card. */
  labels?: { start?: string; stop?: string }
  t?: Theme
} = {}) {
  const t = useT(tp)
  const [own, setOwn] = useState(false)
  const rec = recording ?? own
  const [secs, setSecs] = useState(0)
  useEffect(() => {
    if (!rec) return
    setSecs(0)
    const id = setInterval(() => setSecs((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [rec])
  const toggle = () => {
    if (recording === undefined) setOwn(!rec)
    onChange?.(!rec)
  }
  const mm = String(Math.floor(secs / 60)).padStart(2, '0')
  const ss = String(secs % 60).padStart(2, '0')
  return (
    <View
      style={{ borderRadius: 20, padding: 14, gap: 10, backgroundColor: rec ? t.critC : t.s2, alignSelf: 'stretch' }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>{title}</Text>
            {badge ? (
              <View
                style={{
                  height: 20,
                  paddingHorizontal: 8,
                  borderRadius: 10,
                  backgroundColor: t.okC,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 3,
                }}
              >
                <Icon name="check" size={13} color={t.ok} />
                <Text style={{ ...ui(700), fontSize: 11, color: t.ok }}>{badge}</Text>
              </View>
            ) : null}
          </View>
          {sub ? <Text style={{ ...ui(400), fontSize: 12, color: t.onVar }}>{sub}</Text> : null}
        </View>
        {rec ? <Text style={{ ...mono(700), fontSize: 15, color: t.crit }}>{`${mm}:${ss}`}</Text> : null}
      </View>
      {rec ? <WaveProgress t={t} width={2000} color={t.crit} /> : null}
      {!rec && result ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            paddingVertical: 8,
            paddingHorizontal: 10,
            borderRadius: 14,
            backgroundColor: t.s1,
          }}
        >
          <View
            style={{
              width: 32,
              height: 32,
              borderRadius: 10,
              backgroundColor: result.ok ? t.okC : t.critC,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Icon name={result.ok ? 'description' : 'error'} size={18} color={result.ok ? t.ok : t.crit} />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={{ ...ui(700), fontSize: 13, color: t.on }}>{result.title}</Text>
            <Text numberOfLines={1} style={{ ...mono(400), fontSize: 11, color: t.onVar }}>
              {result.detail}
            </Text>
          </View>
        </View>
      ) : null}
      <Squish
        scale={0.97}
        disabled={disabled}
        onPress={toggle}
        wrap={{ alignSelf: 'stretch', opacity: disabled ? 0.45 : 1 }}
        style={({ pressed }) => ({
          height: 44,
          borderRadius: rec || pressed ? 14 : 22,
          backgroundColor: rec ? t.crit : t.primary,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
        })}
      >
        <Icon name={rec ? 'stop' : 'fiber_manual_record'} size={20} color={rec ? t.onStatus : t.onPrimary} />
        <Text style={{ ...ui(700), fontSize: 14.5, color: rec ? t.onStatus : t.onPrimary }}>
          {rec ? (labels.stop ?? 'Stop & save CSV') : (labels.start ?? 'Record CSV log')}
        </Text>
      </Squish>
    </View>
  )
}
