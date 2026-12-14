import type { StArt, StBadge, StFace, StTok } from '../../engine'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef, useState } from 'react'
import { Animated, Image, Platform, Text, View, type ViewStyle } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { FONT, type Theme } from '@lazarus-ui/native'
import { GenArt, genColors, NATIVE } from './spotifyParts'
import { Spinner } from './wallParts'

// The pieces every Steam tile is drawn from (canon "Block - Tile" `isSt`): art with its name-gradient fallback,
// faces with status rings, badges, corners and the launching veil.

export const FILL = { position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 } as const
/** Near-white ink set over game art, and its 30% bar track. */
const LIGHT = '#f7f6fb'
const camel = (s: string) => s.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())

export function tok(t: Theme, k: StTok): string {
  if (k === 'light') return LIGHT
  if (k === 'lightTrack') return 'rgba(247, 246, 251, 0.3)'
  return (t as unknown as Record<string, string>)[k]
}
/** A canon box-shadow written with `var(--token)` names → the theme's colours (RN draws boxShadow natively). */
export const shadow = (t: Theme, css: string) =>
  css.replace(/var\(--([a-z0-9-]+)\)/g, (_, n: string) => tok(t, camel(n) as StTok))

/** Fades a not-installed / idle game: dimmer, and desaturated where the platform has filters. */
const dimStyle = (dim: number) =>
  dim < 1 ? ({ opacity: dim, ...(Platform.OS === 'ios' ? null : { filter: 'saturate(0.35)' }) } as ViewStyle) : null

/** The name gradient with initials — a game without art (or whose art failed to load). */
function Fallback({ seed, init, fs, small }: { seed: string; init: string; fs: number; small: boolean }) {
  return (
    <View style={FILL}>
      <GenArt seed={seed} corner="tr" />
      <View
        style={[
          FILL,
          small ? { padding: 10, paddingHorizontal: 14 } : { alignItems: 'center', justifyContent: 'center' },
        ]}
      >
        <Text
          style={{
            fontFamily: FONT.uiBold,
            fontSize: fs,
            fontWeight: '800',
            letterSpacing: -0.04 * fs,
            lineHeight: fs,
            color: genColors(seed).ink,
          }}
        >
          {init}
        </Text>
      </View>
    </View>
  )
}

/** One art rect: the image, or the fallback when there is none or it fails to load; a scrim for text over it. */
export function ArtRect({ a, radius = 0 }: { a: StArt; radius?: number }) {
  const [failed, setFailed] = useState(false)
  useEffect(() => setFailed(false), [a.uri])
  return (
    <View
      style={[
        {
          position: 'absolute',
          left: a.x,
          top: a.y,
          width: a.w,
          height: a.h,
          borderRadius: radius,
          overflow: 'hidden',
        },
        dimStyle(a.dim),
      ]}
    >
      {a.uri && !failed ? (
        <Image source={{ uri: a.uri }} style={FILL} resizeMode="cover" onError={() => setFailed(true)} />
      ) : (
        <Fallback seed={a.seed} init={a.init} fs={a.initFs} small={a.initSmall} />
      )}
      {a.scrim !== undefined ? (
        <LinearGradient
          colors={['rgba(14, 12, 22, 0)', 'rgba(14, 12, 22, 0.86)']}
          locations={[a.scrim, 1]}
          style={FILL}
        />
      ) : null}
    </View>
  )
}

/** A game's title over art: its logo PNG when Steam has one, else the name set large and uppercase. */
export function Logo({ text, uri, fs, color }: { text: string; uri?: string; fs: number; color: string }) {
  const [failed, setFailed] = useState(false)
  if (uri && !failed)
    return (
      <Image
        source={{ uri }}
        onError={() => setFailed(true)}
        resizeMode="contain"
        style={{ width: '62%', height: Math.round(fs * 2.2), maxWidth: '100%' }}
        // contain keeps the logo's own aspect; anchor it to the left edge on web like the canon's text.
        {...(Platform.OS === 'web' ? { objectPosition: 'left bottom' } : null)}
      />
    )
  return (
    <Text
      numberOfLines={2}
      style={{
        fontFamily: FONT.uiBold,
        fontSize: fs,
        fontWeight: '800',
        letterSpacing: 0.03 * fs,
        lineHeight: Math.round(fs * 1.0),
        textTransform: 'uppercase',
        color,
        textShadowColor: 'rgba(10, 8, 18, 0.55)',
        textShadowRadius: 14,
        textShadowOffset: { width: 0, height: 2 },
      }}
    >
      {text}
    </Text>
  )
}

/** A person: photo, or the initial on their name's gradient; the status ring is a box-shadow outside the circle. */
export function Face({ t, f, z, fs = 13 }: { t: Theme; f: StFace; z: number; fs?: number }) {
  const c = genColors(f.name)
  return (
    <View style={{ width: z, height: z, borderRadius: z / 2, boxShadow: shadow(t, f.ring) } as ViewStyle}>
      <View
        style={{
          width: z,
          height: z,
          borderRadius: z / 2,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <LinearGradient colors={[c.from, c.to]} start={{ x: 0.25, y: 0 }} end={{ x: 0.75, y: 1 }} style={FILL} />
        {f.img ? (
          <Image source={{ uri: f.img }} style={FILL} resizeMode="cover" />
        ) : (
          <Text style={{ fontFamily: FONT.uiBold, fontSize: fs, fontWeight: '800', color: c.ink }}>{f.init}</Text>
        )}
      </View>
    </View>
  )
}

/** The live dot: pulses .45 ↔ 1 every 1.4 s. */
export function LiveDot({ color, size }: { color: string; size: number }) {
  const v = useRef(new Animated.Value(0.45)).current
  useEffect(() => {
    const half = (to: number) => Animated.timing(v, { toValue: to, duration: 700, useNativeDriver: NATIVE })
    const loop = Animated.loop(Animated.sequence([half(1), half(0.45)]))
    loop.start()
    return () => loop.stop()
  }, [v])
  return (
    <Animated.View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, opacity: v }} />
  )
}

export function Badge({ t, b }: { t: Theme; b: StBadge }) {
  const fg = tok(t, b.fg)
  return (
    <View
      style={{
        position: 'absolute',
        [b.right ? 'right' : 'left']: b.x,
        top: b.y,
        height: 24,
        minWidth: 24,
        paddingLeft: b.text ? (b.live ? 8 : 9) : 0,
        paddingRight: b.text ? 9 : 0,
        borderRadius: 12,
        backgroundColor: tok(t, b.bg),
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: b.text ? 'flex-start' : 'center',
        gap: 5,
      }}
    >
      {b.live ? <LiveDot color={fg} size={8} /> : null}
      {b.text ? (
        <Text style={{ fontFamily: FONT.monoBold, fontSize: 11.5, fontWeight: '700', color: fg }}>{b.text}</Text>
      ) : null}
    </View>
  )
}

export function Corner({ t, c }: { t: Theme; c: { inset: number; icon: string; bg: StTok; fg: StTok } }) {
  return (
    <View
      style={{
        position: 'absolute',
        right: c.inset,
        top: c.inset,
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: tok(t, c.bg),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon name={c.icon} size={18} color={tok(t, c.fg)} />
    </View>
  )
}

/** Launching: the morphing spinner on a scrim until Steam reports the game running. */
export function Veil({ t, z, text }: { t: Theme; z: number; text?: string }) {
  return (
    <View style={[FILL, { backgroundColor: t.scrim, alignItems: 'center', justifyContent: 'center', gap: 8 }]}>
      <View
        style={{
          width: z,
          height: z,
          borderRadius: z / 2,
          backgroundColor: t.s1,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Spinner color={t.primary} size={Math.round(z * 0.45)} />
      </View>
      {text ? (
        <View
          style={{
            height: 24,
            paddingHorizontal: 10,
            borderRadius: 12,
            backgroundColor: t.s1,
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontFamily: FONT.uiBold, fontSize: 12, fontWeight: '700', color: t.on }}>{text}</Text>
        </View>
      ) : null}
    </View>
  )
}
