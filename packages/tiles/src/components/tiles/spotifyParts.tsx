import { oklch } from '@lazarus-ui/core'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef } from 'react'
import { Animated, Easing, Image, Platform, Text, View, type ViewStyle } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { Equalizer } from './nowPlayingParts'

// Shared by the Playlists wall and the Queue (canon "Block - Spotify Playlists - Queue").

export const NATIVE = Platform.OS !== 'web'
/** The canon's cubic-bezier(.2,.8,.2,1) — page slides, rubber-band returns. */
export const EASE = Easing.bezier(0.2, 0.8, 0.2, 1)
const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const

/** A stable hue from a name (FNV-1a, as the canon's `hue()`), so a cover without art keeps its colour. */
function spHue(s: string): number {
  let h = 2166136261
  for (const ch of s) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619) >>> 0
  }
  return Math.round(((h % 997) / 997) * 360 * 7) % 360
}

/** The generated-cover colours: a 150° gradient, a lighter orb, near-white ink. */
export function genColors(seed: string) {
  const h = spHue(seed)
  return {
    from: oklch(0.68, 0.14, h),
    to: oklch(0.4, 0.12, (h + 40) % 360),
    orb: oklch(0.84, 0.11, (h + 160) % 360),
    ink: oklch(0.98, 0.012, h),
  }
}

/** A gradient cover with an orb in one corner (`corner` 'tr' on the wall, 'br' in the queue). */
export function GenArt({ seed, corner = 'br' }: { seed: string; corner?: 'tr' | 'br' }) {
  const c = genColors(seed)
  const orb: ViewStyle =
    corner === 'tr'
      ? { right: '-20%', top: '-20%', width: '72%', height: '72%', opacity: 0.5 }
      : { right: '-22%', bottom: '-22%', width: '66%', height: '66%', opacity: 0.55 }
  return (
    <View style={FILL}>
      <LinearGradient colors={[c.from, c.to]} start={{ x: 0.25, y: 0 }} end={{ x: 0.75, y: 1 }} style={FILL} />
      <View style={[{ position: 'absolute', borderRadius: 9999, backgroundColor: c.orb }, orb]} />
    </View>
  )
}

/** A song's / playlist's square art: the image when there is one, else GenArt. */
export function Art({
  uri,
  seed,
  size,
  radius,
  opacity = 1,
}: {
  uri?: string
  seed: string
  size: number
  radius: number
  opacity?: number
}) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius, overflow: 'hidden', opacity }}>
      {uri ? <Image source={{ uri }} style={FILL} resizeMode="cover" /> : <GenArt seed={seed} />}
    </View>
  )
}

/** The canon skeleton pulse (opacity .45 ↔ 1, 1.4 s), staggered by `delay` ms. */
export function Skel({ style, delay = 0, t }: { style: ViewStyle; delay?: number; t: Theme }) {
  const v = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const half = (to: number) => Animated.timing(v, { toValue: to, duration: 700, useNativeDriver: NATIVE })
    const loop = Animated.loop(Animated.sequence([Animated.delay(delay), half(1), half(0.45)]))
    loop.start()
    return () => loop.stop()
  }, [v, delay])
  return <Animated.View style={[{ backgroundColor: t.s3, opacity: v }, style]} />
}

/** A centred message on the tile (canon `msg`): an icon in a --s2 circle, a title, and a line under it. */
export function Msg({
  t,
  cw,
  ch,
  icon,
  title,
  sub,
}: {
  t: Theme
  cw: number
  ch: number
  icon: string
  title: string
  sub?: string
}) {
  const big = cw >= 4 && ch >= 4
  const tiny = cw < 2 || ch < 2
  const circle = big ? 72 : tiny ? 30 : 48
  return (
    <View style={[FILL, { padding: 10, alignItems: 'center', justifyContent: 'center', gap: tiny ? 4 : 8 }]}>
      <View
        style={{
          width: circle,
          height: circle,
          borderRadius: circle / 2,
          backgroundColor: t.s2,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={big ? 34 : tiny ? 18 : 24} color={t.onVar} />
      </View>
      <Text
        style={{
          fontFamily: FONT.uiBold,
          fontSize: big ? 19 : tiny ? 12 : 14.5,
          fontWeight: '700',
          letterSpacing: -0.2,
          color: t.on,
          textAlign: 'center',
        }}
      >
        {title}
      </Text>
      {sub && !tiny ? (
        <Text style={{ fontSize: 12.5, lineHeight: 17, color: t.onVar, textAlign: 'center', maxWidth: 220 }}>
          {sub}
        </Text>
      ) : null}
    </View>
  )
}

/** "PLAYING" / "PAUSED" with the moving equaliser or a pause glyph (the queue's now card). */
export function NowState({ t, playing }: { t: Theme; playing: boolean }) {
  const c = playing ? t.primary : t.onVar
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 14 }}>
      {playing ? <Equalizer color={c} /> : <Icon name="pause" size={16} color={c} />}
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 11, fontWeight: '700', letterSpacing: 0.77, color: c }}>
        {playing ? 'PLAYING' : 'PAUSED'}
      </Text>
    </View>
  )
}
