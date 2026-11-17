// Building blocks of the Now Playing tile (album art, equalizer, progress, transport button) — split from
// NowPlayingWidget so each file stays one responsibility.
import type React from 'react'
import { useEffect, useRef, useState } from 'react'
import { Animated, Easing, Image, Platform, Pressable, View, type ViewInstance } from 'react-native'
import Svg, { Circle, Defs, Path, Rect, Stop, LinearGradient as SvgGradient } from 'react-native-svg'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'

export const MONO = 'GeistMono_700Bold'
export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`

const WEB = Platform.OS === 'web'

// The scrolling waveform path (one 28px period repeated across 428px), matching the design.
const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 1; x <= 428; x++) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()

/** A 0→1 value looping every `ms` while `run` — native's stand-in for a web CSS keyframe (the web keeps its CSS
 * animation, so nothing ticks in JS there). Native driver: it runs off the JS thread. */
function useLoop(ms: number, run: boolean): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (WEB || !run || ms <= 0) return
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }),
    )
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [v, ms, run])
  return v
}

/** Album-art square: the user's image, or the v2 gradient placeholder (tertiary→pc→tc + a primary orb). */
export function Art({ t, size, uri, radius = 16 }: { t: Theme; size: number; uri?: string; radius?: number }) {
  if (uri) return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: radius }} />
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden' }}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Defs>
          <SvgGradient id="np-art" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={t.tertiary} />
            <Stop offset="0.55" stopColor={t.pc} />
            <Stop offset="1" stopColor={t.tc} />
          </SvgGradient>
        </Defs>
        <Rect width="100" height="100" fill="url(#np-art)" />
        <Circle cx="92" cy="92" r="30" fill={t.primary} opacity={0.55} />
      </Svg>
    </View>
  )
}

// lzEq's curve sampled over one cycle — .35 → 1 → .35, eased — so a linear loop can start at any phase.
const EQ_STEPS = Array.from({ length: 13 }, (_, i) => i / 12)
const eqAt = (x: number) => 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(2 * Math.PI * x))

/** One equalizer bar: scaleY .35 → 1 → .35 from the bottom (canon lzEq); `delay` offsets its cycle. */
function EqBar({ color, ms, delay }: { color: string; ms: number; delay: number }) {
  const v = useLoop(ms, true)
  const base = { width: 3, height: 11, borderRadius: 2, backgroundColor: color, transformOrigin: 'bottom' } as const
  if (WEB) return <View style={{ ...base, animation: `lzEq ${ms}ms ease-in-out ${-delay}ms infinite` } as object} />
  const p = delay / ms // start part-way through, like the web's negative animation-delay
  const scaleY = v.interpolate({ inputRange: EQ_STEPS, outputRange: EQ_STEPS.map((x) => eqAt((x + p) % 1)) })
  return <Animated.View style={[base, { transform: [{ scaleY }] }]} />
}

/** The three animated "playing" equalizer bars. */
export function Equalizer({ color }: { color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 11 }}>
      <EqBar color={color} ms={800} delay={0} />
      <EqBar color={color} ms={600} delay={200} />
      <EqBar color={color} ms={1000} delay={500} />
    </View>
  )
}

/** Wave progress bar: the fill is a left slice (width = pct) of a scrolling waveform, then a flat track.
 * `line` swaps it for the plain style: a 3.2px --track bar with a --primary fill. With `onSeek` it's a seek bar:
 * a tap anywhere along it (a finger-tall hit strip) seeks to that fraction of the track. */
export function WaveProgress(p: {
  t: Theme
  pct: number
  playing: boolean
  trackH?: number
  line?: boolean
  onSeek?: (fraction: number) => void
}) {
  const ref = useRef<ViewInstance>(null)
  if (!p.onSeek) return <WaveBar {...p} />
  const onSeek = p.onSeek
  return (
    <Pressable
      ref={ref}
      hitSlop={{ top: 12, bottom: 12 }}
      onPress={(e) => {
        const x = e.nativeEvent.pageX
        // pageX against the bar's own box (locationX is relative to whichever child was hit — the SVG on the web).
        ref.current?.measure((_x, _y, w, _h, left) => {
          if (w > 0) onSeek(Math.max(0, Math.min(1, (x - left) / w)))
        })
      }}
      style={WEB ? ({ cursor: 'pointer' } as object) : undefined}
    >
      <WaveBar {...p} />
    </Pressable>
  )
}

function WaveBar({
  t,
  pct,
  playing,
  trackH = 3.2,
  line,
}: {
  t: Theme
  pct: number
  playing: boolean
  trackH?: number
  line?: boolean
}) {
  const w = `${Math.max(0, Math.min(100, pct))}%` as const
  // One 28px wave period per 1.4 s (canon lzWave), shifting the path left.
  const v = useLoop(1400, playing && !line)
  if (line) {
    return (
      <View style={{ height: 10, justifyContent: 'center' }}>
        <View style={{ height: 3.2, borderRadius: 2, backgroundColor: t.track }}>
          <View
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              bottom: 0,
              width: w,
              borderRadius: 2,
              backgroundColor: t.primary,
            }}
          />
        </View>
      </View>
    )
  }
  const wave = (
    <Svg width={428} height={10} viewBox="0 0 428 10">
      <Path
        d={playing ? WAVE : 'M 0 5 L 428 5'}
        fill="none"
        stroke={t.primary}
        strokeWidth={3.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
  return (
    <View style={{ height: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View style={{ width: w, height: 10, overflow: 'hidden', borderRadius: 999 }}>
        {WEB ? (
          <View style={{ animation: playing ? 'lzWave 1.4s linear infinite' : undefined } as object}>{wave}</View>
        ) : (
          <Animated.View
            style={{ transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -28] }) }] }}
          >
            {wave}
          </Animated.View>
        )}
      </View>
      <View style={{ flex: 1, height: trackH, borderRadius: 2, backgroundColor: t.track }} />
    </View>
  )
}

/** A scrolling one-line title (canon compact Now Playing): two copies slide left on a loop, −50% per cycle, so
 * the seam is invisible (web CSS `lzMarq`; native measures one copy and slides by its width). */
export function Marquee({ children }: { children: React.ReactNode }) {
  const [copyW, setCopyW] = useState(0)
  const v = useLoop(12000, copyW > 0)
  const copy = (measure: boolean) => (
    <View
      style={{ flexShrink: 0, paddingRight: 28 }}
      onLayout={measure ? (e) => setCopyW(e.nativeEvent.layout.width) : undefined}
    >
      {children}
    </View>
  )
  if (WEB) {
    return (
      <View style={{ overflow: 'hidden' }}>
        <View
          style={
            {
              flexDirection: 'row',
              alignSelf: 'flex-start',
              whiteSpace: 'nowrap',
              animation: 'lzMarq 12s linear infinite',
            } as object
          }
        >
          {copy(false)}
          {copy(false)}
        </View>
      </View>
    )
  }
  return (
    <View style={{ overflow: 'hidden' }}>
      <Animated.View
        style={{
          flexDirection: 'row',
          alignSelf: 'flex-start',
          transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -copyW] }) }],
        }}
      >
        {copy(true)}
        {copy(false)}
      </Animated.View>
    </View>
  )
}

/** What a screen reader (and a test) calls a transport button, by its glyph. */
const LABELS: Record<string, string> = {
  skip_previous: 'Previous',
  skip_next: 'Next',
  play_arrow: 'Play',
  pause: 'Pause',
  shuffle: 'Shuffle',
  repeat: 'Repeat',
  repeat_one: 'Repeat one',
  favorite: 'Like',
  replay_10: 'Back 10 seconds',
  forward_10: 'Forward 10 seconds',
}

/** A round/squircle transport button. Pressed it reacts like the canon buttons: it springs down (.9) and its
 * corners square off; a bare (transparent) one also dims. The press lives here — the Now Playing tile itself
 * isn't a button (`pluginTileTappable`). */
export function CtrlBtn({
  icon,
  size,
  diameter,
  radius,
  bg,
  color,
  onPress,
}: {
  icon: string
  size: number
  diameter: number
  radius: number
  bg: string
  color: string
  onPress?: () => void
}) {
  const scale = useRef(new Animated.Value(1)).current
  const [down, setDown] = useState(false)
  const press = (on: boolean) => {
    setDown(on)
    Animated.spring(scale, { toValue: on ? 0.9 : 1, useNativeDriver: !WEB, speed: 30, bounciness: 8 }).start()
  }
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => press(true)}
      onPressOut={() => press(false)}
      hitSlop={4}
      accessibilityRole="button"
      accessibilityLabel={LABELS[icon] ?? icon}
      style={WEB ? ({ cursor: 'pointer' } as object) : undefined}
    >
      <Animated.View
        style={{
          width: diameter,
          height: diameter,
          borderRadius: down ? radius * 0.6 : radius,
          backgroundColor: bg,
          opacity: down && bg === 'transparent' ? 0.55 : 1,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [{ scale }],
        }}
      >
        <Icon name={icon} size={size} color={color} />
      </Animated.View>
    </Pressable>
  )
}

/** The −10 s / +10 s button beside Prev / Next — only when the player takes jumps (`onJump`). */
export function JumpBtn({
  t,
  by,
  size,
  diameter,
  onJump,
}: {
  t: Theme
  by: -10 | 10
  size: number
  diameter: number
  onJump?: (seconds: -10 | 10) => void
}) {
  if (!onJump) return null
  return (
    <CtrlBtn
      icon={by < 0 ? 'replay_10' : 'forward_10'}
      size={size}
      diameter={diameter}
      radius={diameter / 2}
      bg="transparent"
      color={t.on}
      onPress={() => onJump(by)}
    />
  )
}
