import { useRef } from 'react'
import { View, Text, ScrollView } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import type { WidgetBox } from './helpers'
import { Fader } from './Fader'
import { useTileSurface } from '../Tile'
import { Avatar, isDarkBg, MAX_VOL, surfaceTokens, volColorFor, type VoiceUser } from './voiceGridParts'

const COL_W = 56 // one member column (canon); the row scrolls only if they don't all fit

// Module-level (NOT inline in render): an inline component makes a new function type each render, remounting
// the subtree and reloading the avatar <Image>s — the flicker the voice grid already fixed the same way.
function Shell({ t, box, children }: { t: Theme; box: WidgetBox; children: React.ReactNode }) {
  return (
    <View
      style={[box, { backgroundColor: useTileSurface(t), borderRadius: 24, padding: 10, gap: 10, overflow: 'hidden' }]}
    >
      {children}
    </View>
  )
}
function Header({ t, meta }: { t: Theme; meta?: string }) {
  return (
    <View
      style={{
        height: 34,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 12,
        borderRadius: 14,
        backgroundColor: t.s2,
      }}
    >
      <Icon name="tune" size={17} color={t.onVar} />
      <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.on }}>Voice mixer</Text>
      {meta ? (
        <Text
          numberOfLines={1}
          style={{
            marginLeft: 'auto',
            flexShrink: 1,
            fontFamily: FONT.monoBold,
            fontSize: 12.5,
            fontWeight: '600',
            color: t.onVar,
          }}
        >
          {meta}
        </Text>
      ) : null}
    </View>
  )
}

export interface VoiceMixerProps {
  t: Theme
  box: WidgetBox
  /** The voice channel you're in; null/empty = not in voice. */
  channel?: string | null
  users?: VoiceUser[]
  /** A member's fader moved (0–200), debounced 250 ms per member. */
  onUserVolume?: (userId: string, volume: number) => void
  /** The faders' notch, % (tile setting; default 5). */
  step?: number
}

/**
 * The whole voice channel as a bank of vertical faders (canon isMixer) — one column per member: avatar,
 * fader, percentage — so you set everyone's volume right in the tile. Your own column is read-only: a quiet
 * fill and a lock.
 */
export function VoiceMixer({ t, box, channel, users = [], onUserVolume, step = 5 }: VoiceMixerProps) {
  const s = surfaceTokens(t, isDarkBg(t.bg))
  const inVoice = !!channel
  // One debounce timer per user (a single finger drags one column at a time, but keep them independent).
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({})

  const set = (userId: string, volume: number) => {
    clearTimeout(timers.current[userId])
    timers.current[userId] = setTimeout(() => onUserVolume?.(userId, volume), 250)
  }

  if (!inVoice) {
    return (
      <Shell t={t} box={box}>
        <Header t={t} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="headset_off" size={26} color={t.onVar} />
          <Text style={{ fontFamily: FONT.ui, fontSize: 13.5, color: t.onVar }}>Not in a voice channel</Text>
        </View>
      </Shell>
    )
  }

  const columns = users.map((u) => {
    const vol = u.volume ?? 100
    return (
      <View key={u.id} style={{ width: COL_W, alignItems: 'center', gap: 6 }}>
        <Avatar
          t={t}
          user={u}
          size={30}
          ok={s.ok}
          cardColor={t.s1}
          badge={13}
          ring={u.speaking ? undefined : { color: 'transparent', width: 0 }}
        />
        <View style={{ flex: 1, width: 44, minHeight: 0 }}>
          <Fader
            t={t}
            value={vol}
            max={MAX_VOL}
            orientation="v"
            step={step}
            onChange={(v) => set(u.id, v)}
            disabled={!!u.self}
            color={u.self ? t.onVar : undefined}
          />
          {u.self ? (
            <View
              style={{ position: 'absolute', top: 8, left: 0, right: 0, alignItems: 'center' }}
              pointerEvents="none"
            >
              <Icon name="lock" size={15} color={t.onVar} />
            </View>
          ) : null}
        </View>
        <Text
          style={{
            fontFamily: FONT.monoBold,
            fontSize: 12.5,
            fontWeight: '700',
            letterSpacing: -0.5,
            color: u.self ? t.onVar : volColorFor(t, vol),
          }}
        >
          {vol}%
        </Text>
      </View>
    )
  })
  const fits = users.length * COL_W <= box.width - 20

  return (
    <Shell t={t} box={box}>
      <Header t={t} meta={`${channel} · ${users.length}`} />
      {fits ? (
        <View style={{ flex: 1, minHeight: 0, flexDirection: 'row', justifyContent: 'space-around' }}>{columns}</View>
      ) : (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flex: 1 }}
          contentContainerStyle={{ gap: 4 }}
        >
          {columns}
        </ScrollView>
      )}
    </Shell>
  )
}
