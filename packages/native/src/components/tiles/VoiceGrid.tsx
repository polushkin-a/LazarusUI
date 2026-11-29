import { frameTile, KINDS, type Member } from '@lazarus-ui/core'
import { type ReactNode, useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import { SizedTile } from '../SizedTile'
import type { WidgetBox } from './helpers'
import type { VoiceUser } from './voiceGridParts'
import { VoiceGridPopup } from './VoiceGridPopup'
import { useTileSurface, useTileScale } from '../Tile'

// NB: these are MODULE-LEVEL components. Defining them inside VoiceGrid would make them new function types on
// every render, so React would remount the subtree each telemetry tick — reloading the avatar <Image>s and
// making the icons flicker on the PC.
function Shell({ t, box, children }: { t: Theme; box: WidgetBox; children: ReactNode }) {
  return (
    <View style={[box, { backgroundColor: useTileSurface(t), borderRadius: 24, padding: 10, overflow: 'hidden' }]}>
      {children}
    </View>
  )
}

// Canon isVoice header: a 34px --s2 pill — icon + title (13.5/700) + member count. In voice it's all --ok (the
// channel, or who's speaking); out of voice it's a quiet "Voice".
function Header({
  t,
  icon,
  title,
  color,
  count,
}: {
  t: Theme
  icon: string
  title: string
  color: string
  count?: number
}) {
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
      <Icon name={icon} size={17} color={color} />
      <Text
        numberOfLines={1}
        style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color, flexShrink: 1 }}
      >
        {title}
      </Text>
      <Text
        style={{ marginLeft: 'auto', fontFamily: FONT.monoBold, fontSize: 12.5, fontWeight: '600', color: t.onVar }}
      >
        {count ?? ''}
      </Text>
    </View>
  )
}

/** A member's initials (two words → two letters) and a stable hue from their id, for faces without a picture. */
const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
const hueOf = (id: string) => [...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 11)

/** The speaking line for the header: "Sasha is speaking", "Sasha and Dmitri are speaking", "3 are speaking". */
function speakingTitle(names: string[]): string {
  if (names.length === 1) return `${names[0]} ${names[0] === 'You' ? 'are' : 'is'} speaking`
  if (names.length === 2) return `${names[0]} and ${names[1]} are speaking`
  return `${names.length} are speaking`
}

export interface VoiceGridProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  /** The voice channel you're in; null/empty = not in voice. */
  channel?: string | null
  users?: VoiceUser[]
  /** Out of voice: a channel to offer a "Join <name>" pill for. */
  joinTarget?: string | null
  onJoin?: () => void
  /** A member's volume from the tap-a-face mixer sheet (debounced 300 ms). */
  onUserVolume?: (userId: string, volume: number) => void
  /** The sheet fader's notch, % (tile setting; default 5). */
  step?: number
}

/**
 * Voice-channel tile (canon isVoice): an opaque, token-coloured roster of the channel. The header names who's
 * speaking (else the channel); each speaking avatar gets an --ok ring and morphs toward a rounded square, muted
 * members dim with a --crit badge. Tapping a face opens the bottom-sheet mixer on that member.
 */
export function VoiceGrid({
  t,
  box,
  cell = 74,
  channel,
  users = [],
  joinTarget,
  onJoin,
  onUserVolume,
  step,
}: VoiceGridProps) {
  const scale = useTileScale()
  const [openId, setOpenId] = useState<string | null>(null)
  const inVoice = !!channel && users.length > 0

  // ── Not in voice ── With a join target, a primary "Join <channel>" pill connects you to it.
  if (!inVoice) {
    return (
      <Shell t={t} box={box}>
        <Header t={t} icon="headset_off" title="Voice" color={t.onVar} />
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
          <Text style={{ fontFamily: FONT.ui, fontSize: 13.5, color: t.onVar, textAlign: 'center' }}>
            Not in a voice channel
          </Text>
          {joinTarget ? (
            <Pressable
              onPress={onJoin}
              accessibilityRole="button"
              style={{
                height: 44,
                paddingHorizontal: 16,
                borderRadius: 22,
                backgroundColor: t.primary,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Icon name="call" size={18} color={t.onPrimary} />
              <Text style={{ fontFamily: FONT.uiBold, fontSize: 13.5, fontWeight: '700', color: t.onPrimary }}>
                Join {joinTarget}
              </Text>
            </Pressable>
          ) : null}
        </View>
      </Shell>
    )
  }

  // ── Roster ── on the sizing engine (canon «Tile sizing» §03, the voice grid): faces as big as fit, never under
  // 28 px, the rest a "+N" chip; the header says who's speaking (else the channel). A face opens its volume sheet.
  const speaking = users.filter((u) => u.speaking).map((u) => (u.self ? 'You' : u.name.split(' ')[0]))
  const frame = frameTile(KINDS.voice, box.width, box.height, {
    scale,
    cell,
    d: {
      channel: speaking.length ? speakingTitle(speaking) : (channel ?? ''),
      members: users.map((u): Member => [initialsOf(u.name), hueOf(u.id), !!u.speaking, !!u.muted, u.avatar]),
    },
  })
  const shown = frame.nodes.filter((n) => /^tap:\d+$/.test(n.hit ?? '')).length

  return (
    <>
      <SizedTile
        t={t}
        box={box}
        frame={frame}
        onTap={(id) => setOpenId(users[id === 'more' ? shown : Number(id)]?.id ?? null)}
        labels={{
          ...Object.fromEntries(users.map((u, i) => [String(i), u.self ? `${u.name} (you)` : u.name])),
          more: `${users.length - shown} more`,
        }}
      />
      <VoiceGridPopup
        t={t}
        users={users}
        channel={channel}
        openId={openId}
        onPick={setOpenId}
        onClose={() => setOpenId(null)}
        onUserVolume={onUserVolume}
        step={step}
      />
    </>
  )
}
