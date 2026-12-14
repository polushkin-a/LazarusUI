import { oklch } from '@lazarus-ui/core'
import { View, Text, Image } from 'react-native'
import { LinearGradient } from 'expo-linear-gradient'
import { Icon } from '@lazarus-ui/native'
import type { Theme } from '@lazarus-ui/native'

/** One voice participant. `volume` is a per-user scale (0–200, 100 = default); `speaking` drives the live
 * active-speaker ring. */
export interface VoiceUser {
  id: string
  name: string
  /** Avatar image URI; a hue-from-id gradient with initials is drawn without one. */
  avatar?: string
  speaking?: boolean
  volume?: number
  self?: boolean
  muted?: boolean
}

export const MAX_VOL = 200

// ── colour helpers ──
function rgbOf(hex: string): [number, number, number] {
  const h = hex.slice(1)
  const n = Number.parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
export function withAlpha(hex: string, a: number): string {
  if (!hex?.startsWith('#')) return hex
  const [r, g, b] = rgbOf(hex)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}
export function isDarkBg(hex: string): boolean {
  if (!hex?.startsWith('#')) return true
  const [r, g, b] = rgbOf(hex)
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.5
}
/** Stable hue from a user id → the avatar's colour when there's no photo (design's hsl pair). */
function hueFor(seed: string): number {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return h % 360
}
function gradColors(hue: number): [string, string] {
  return [`hsl(${hue}, 58%, 58%)`, `hsl(${(hue + 34) % 360}, 52%, 42%)`]
}
/** Volume → its semantic colour: 0 = crit (muted), >150 = warn (boosted), else primary. */
export function volColorFor(t: Theme, v: number): string {
  return v === 0 ? t.crit : v > 150 ? t.warn : t.primary
}

export interface SurfaceTokens {
  cardHi: string
  track: string
  scrim: string
  ok: string
}
/** v2 design tokens — opaque tonal washes over --card/--bg, so nothing depends on what's behind the sheet.
 * `--card-hi` (elevated block), `--track` (recessed groove), `--scrim` (a plain dim, NOT a blur), `--ok`. */
export function surfaceTokens(t: Theme, dark: boolean): SurfaceTokens {
  return {
    cardHi: dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.035)',
    track: dark ? 'rgba(0,0,0,0.28)' : withAlpha(t.on, 0.12),
    scrim: dark ? 'rgba(16,18,26,0.88)' : 'rgba(41,45,62,0.42)',
    ok: t.ok, // the v2 --ok token (the speaking signal)
  }
}

const SPEAK_DARK = oklch(0.88, 0.22, 148)
const SPEAK_LIGHT = oklch(0.62, 0.2, 148)
const speakGreen = (dark: boolean) => (dark ? SPEAK_DARK : SPEAK_LIGHT)

/** A circular avatar: photo or hsl-gradient-with-initial, a ring (speaking = thick --ok, idle = --outline),
 * dimmed when muted, and a corner badge (muted = --crit mic_off, speaking = --ok graphic_eq). */
export function Avatar({
  t,
  user,
  size,
  ok,
  cardColor,
  badge = Math.max(16, size * 0.3),
  ring,
}: {
  t: Theme
  user: VoiceUser
  size: number
  ok: string
  cardColor: string
  badge?: number
  /** Override the status ring (e.g. the mixer's selected member gets a --primary ring). */
  ring?: { color: string; width: number }
}) {
  // Speaking: a 4 px ring in a livelier green than --ok (lighter + more chroma on dark, deeper on light), so the
  // speaker reads at a glance.
  const ringColor = ring?.color ?? (user.speaking ? speakGreen(isDarkBg(t.bg)) : t.outline)
  const ringW = ring?.width ?? (user.speaking ? 4 : 2)
  const badgeColor = user.muted ? t.crit : ok
  // v2: a speaking member morphs from a circle to a rounded square (34% radius).
  const radius = user.speaking ? Math.round(size * 0.34) : size / 2
  return (
    <View style={{ width: size, height: size }}>
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          overflow: 'hidden',
          opacity: user.muted ? 0.55 : 1,
        }}
      >
        {user.avatar ? (
          <Image source={{ uri: user.avatar }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <LinearGradient
            colors={gradColors(hueFor(user.id))}
            start={{ x: 0.1, y: 0 }}
            end={{ x: 0.9, y: 1 }}
            style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ color: '#fff', fontWeight: '700', fontSize: size * 0.38 }}>
              {user.name.slice(0, 1).toUpperCase()}
            </Text>
          </LinearGradient>
        )}
      </View>
      {ringW > 0 ? (
        // The status ring sits OUTSIDE the face (canon `box-shadow: 0 0 0 3px`), so speaking never shrinks the
        // picture — a border inside ate 3 px of it on every side.
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: -ringW,
            top: -ringW,
            right: -ringW,
            bottom: -ringW,
            borderRadius: radius + ringW,
            borderWidth: ringW,
            borderColor: ringColor,
          }}
        />
      ) : null}
      {user.muted || user.speaking ? (
        <View
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: badge,
            height: badge,
            borderRadius: badge / 2,
            backgroundColor: badgeColor,
            borderWidth: 2,
            borderColor: cardColor,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={user.muted ? 'mic_off' : 'graphic_eq'} size={badge * 0.58} color={t.onStatus} />
        </View>
      ) : null}
    </View>
  )
}
