// Building blocks of the Now Playing tile (album art, equalizer, progress, transport button) — split from
// NowPlayingWidget so each file stays one responsibility.
import type React from 'react'
import { View, Pressable, Image } from 'react-native'
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Rect, Circle, Path } from 'react-native-svg'
import { Icon } from '../../icons/Icon'
import type { Theme } from '../../theme'

export const MONO = 'GeistMono_700Bold'
export const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`

// The scrolling waveform path (one 28px period repeated across 428px), matching the design.
const WAVE = (() => {
  let d = 'M 0 5'
  for (let x = 1; x <= 428; x++) d += ` L ${x} ${(5 + Math.sin((x / 28) * Math.PI * 2) * 1.9).toFixed(2)}`
  return d
})()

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

/** The three animated "playing" equalizer bars (web animates via CSS; native renders static). */
export function Equalizer({ color }: { color: string }) {
  const bar = (anim: string): object => ({
    width: 3,
    height: 11,
    borderRadius: 2,
    backgroundColor: color,
    transformOrigin: 'bottom',
    animation: anim,
  })
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 11 }}>
      <View style={bar('lzEq .8s ease-in-out infinite')} />
      <View style={bar('lzEq .6s ease-in-out -.2s infinite')} />
      <View style={bar('lzEq 1s ease-in-out -.5s infinite')} />
    </View>
  )
}

/** Wave progress bar: the fill is a left slice (width = pct) of a scrolling waveform, then a flat track.
 * `line` swaps it for the plain style: a 3.2px --track bar with a --primary fill. */
export function WaveProgress({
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
  return (
    <View style={{ height: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <View style={{ width: w, height: 10, overflow: 'hidden', borderRadius: 999 }}>
        <Svg
          width={428}
          height={10}
          viewBox="0 0 428 10"
          style={{ animation: playing ? 'lzWave 1.4s linear infinite' : undefined } as object}
        >
          <Path
            d={playing ? WAVE : 'M 0 5 L 428 5'}
            fill="none"
            stroke={t.primary}
            strokeWidth={3.2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <View style={{ flex: 1, height: trackH, borderRadius: 2, backgroundColor: t.track }} />
    </View>
  )
}

/** A scrolling one-line title (canon compact Now Playing): two copies slide left on a loop (web CSS `lzMarq`,
 * −50% per cycle, so the seam is invisible). Native renders the first copy, clipped. */
export function Marquee({ children }: { children: React.ReactNode }) {
  const copy = <View style={{ flexShrink: 0, paddingRight: 28 }}>{children}</View>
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
        {copy}
        {copy}
      </View>
    </View>
  )
}

/** A round/squircle transport button. */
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
  return (
    <Pressable
      onPress={onPress}
      style={{
        width: diameter,
        height: diameter,
        borderRadius: radius,
        backgroundColor: bg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={icon} size={size} color={color} />
    </Pressable>
  )
}
