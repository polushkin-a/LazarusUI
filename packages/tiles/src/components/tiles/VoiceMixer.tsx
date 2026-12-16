import { radiusFor } from '@lazarus-ui/core'
import { KINDS, frameTile } from '../../engine'
import { useEffect, useRef, useState } from 'react'
import { Text, View } from 'react-native'
import { Icon } from '@lazarus-ui/native'
import { useTileText } from '../text'
import { FONT, type Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import type { ZoneValue } from '../sizedZones'
import { useTileSurface, useTileScale } from '@lazarus-ui/native'
import type { WidgetBox } from './helpers'
import { MAX_VOL, type VoiceUser } from './voiceGridParts'

/** A dragged level shows until its echo arrives (or this long). */
const HOLD_MS = 700
/** Each channel's level goes out at most this often while dragging. */
const SEND_MS = 250

export interface VoiceMixerProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  /** The voice channel you're in; null/empty = not in voice. */
  channel?: string | null
  /** The channels: voice members (Discord) or audio sources (OBS). A user's `icon` overrides the person glyph. */
  users?: (VoiceUser & { icon?: string })[]
  /** A channel's fader moved (0–200), debounced 250 ms per channel. */
  onUserVolume?: (userId: string, volume: number) => void
  /** A channel's icon tapped (canon: tap = mute). */
  onUserMute?: (userId: string) => void
  /** The faders' notch, % (tile setting; default 5). */
  step?: number
  /** Tile setting «Icons outside»: each channel's icon as a button above its fader on big tiles. */
  iconsOut?: boolean
}

/**
 * A bank of faders (canon «Tile sizing» §01, the Mixer kind): Discord's voice channel or OBS's audio sources — vertical
 * columns while they fit at least 40 × 120, rows otherwise; extra channels page (tap the dots). Your own Discord column
 * is read-only (a lock).
 */
export function VoiceMixer({
  t,
  box,
  cell = 74,
  channel,
  users = [],
  onUserVolume,
  onUserMute,
  step = 5,
  iconsOut,
}: VoiceMixerProps) {
  const scale = useTileScale()
  const text = useTileText()
  const surface = useTileSurface(t)
  const [page, setPage] = useState(0)
  const [drag, setDrag] = useState<Record<string, number>>({})
  // The channel a finger is on (until it rests): its value gets the room before its icon.
  const [active, setActive] = useState<string | null>(null)
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})
  const unsent = useRef<Record<string, number>>({}) // a level still waiting for its send, by user
  const send = useRef(onUserVolume)
  send.current = onUserVolume
  useEffect(
    () => () => {
      Object.values(timers.current).forEach(clearTimeout)
      // Gone before a level went out: send it now, or the PC never hears the last move.
      for (const [id, v] of Object.entries(unsent.current)) send.current?.(id, v)
    },
    [],
  )
  const notch = Math.max(1, step || 0) // 0 / NaN would make every level NaN
  // Echoes: a level the plugin confirmed is its own again.
  useEffect(() => {
    const done = users.filter((u) => drag[u.id] !== undefined && u.volume === drag[u.id]).map((u) => u.id)
    if (done.length) setDrag((d) => Object.fromEntries(Object.entries(d).filter(([k]) => !done.includes(k))))
  }, [users, drag])

  if (!channel)
    return (
      <View
        style={[
          box,
          {
            backgroundColor: surface,
            borderRadius: radiusFor(cell),
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            padding: 10,
          },
        ]}
      >
        <Icon name="headset_off" size={26} color={t.onVar} />
        <Text style={{ fontFamily: FONT.ui, fontSize: 13.5, color: t.onVar, textAlign: 'center' }}>
          {text.notInVoice}
        </Text>
      </View>
    )

  const level = (u: VoiceUser) => drag[u.id] ?? u.volume ?? 100
  const frame = frameTile(KINDS.mixer, box.width, box.height, {
    scale,
    text,
    cell,
    iconsOut,
    d: {
      page,
      channels: users.map((u) => ({
        name: u.name,
        g: u.self ? 'lock' : (u.icon ?? 'person'),
        v: Math.max(0, Math.min(1, level(u) / MAX_VOL)),
        val: String(level(u)),
        muted: !!u.muted,
        s200: true,
        drag: active === u.id,
      })),
    },
  })

  const onFader = (id: string, v: number) => {
    const u = users[Number(id)]
    if (!u || u.self) return
    const next = Math.max(0, Math.min(MAX_VOL, Math.round((v * MAX_VOL) / notch) * notch))
    if (next === level(u)) return
    setDrag((d) => ({ ...d, [u.id]: next }))
    clearTimeout(timers.current[u.id])
    unsent.current[u.id] = next
    timers.current[u.id] = setTimeout(() => {
      delete unsent.current[u.id]
      onUserVolume?.(u.id, next)
    }, SEND_MS)
    clearTimeout(timers.current[`h${u.id}`])
    setActive(u.id)
    timers.current[`h${u.id}`] = setTimeout(() => {
      setDrag(({ [u.id]: _, ...rest }) => rest)
      setActive((a) => (a === u.id ? null : a))
    }, HOLD_MS + SEND_MS)
  }
  const onTap = (id: string) => {
    if (id === 'page') return setPage((p) => p + 1)
    const u = users[Number(id.replace('mute.', ''))]
    if (u && !u.self) onUserMute?.(u.id)
  }

  const labels: Record<string, string> = {}
  const values: Record<string, ZoneValue> = {}
  users.forEach((u, i) => {
    labels[i] = u.self ? `${u.name}${text.youMark}` : u.name
    labels[`mute.${i}`] = u.muted ? text.unmuteNamed(u.name) : text.muteNamed(u.name)
    // Your own column is read-only: read, not adjustable.
    values[i] = {
      now: Math.max(0, Math.min(1, level(u) / MAX_VOL)),
      step: notch / MAX_VOL,
      text: `${level(u)}%`,
      fixed: !!u.self,
    }
  })
  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onFader={onUserVolume ? onFader : undefined}
      onTap={onTap}
      labels={labels}
      values={values}
    />
  )
}
