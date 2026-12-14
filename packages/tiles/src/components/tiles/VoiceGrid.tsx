import { frameTile, KINDS, type Member } from '../../engine'
import { useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import type { WidgetBox } from './helpers'
import type { VoiceUser } from './voiceGridParts'
import { VoiceGridPopup } from './VoiceGridPopup'
import { useTileScale } from '@lazarus-ui/native'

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

  // On the sizing engine (canon round 16 `voiceOld`, every size): the header says who's speaking (else the channel),
  // faces as big as fit, the rest a "+N" chip; out of voice a "Join <channel>" pill. A face opens its volume sheet.
  const speaking = inVoice ? users.filter((u) => u.speaking).map((u) => (u.self ? 'You' : u.name.split(' ')[0])) : []
  const frame = frameTile(KINDS.voice, box.width, box.height, {
    scale,
    cell,
    d: {
      channel: speaking.length ? speakingTitle(speaking) : (channel ?? ''),
      members: inVoice
        ? users.map((u): Member => [initialsOf(u.name), hueOf(u.id), !!u.speaking, !!u.muted, u.avatar])
        : [],
      join: joinTarget ?? undefined,
    },
  })
  const shown = frame.nodes.filter((n) => /^tap:\d+$/.test(n.hit ?? '')).length

  return (
    <>
      <SizedTile
        t={t}
        box={box}
        frame={frame}
        onTap={(id) =>
          id === 'join'
            ? onJoin?.()
            : setOpenId(
                (id === 'tap' ? (users.find((u) => u.speaking) ?? users[0]) : users[id === 'more' ? shown : Number(id)])
                  ?.id ?? null,
              )
        }
        labels={{
          ...Object.fromEntries(users.map((u, i) => [String(i), u.self ? `${u.name} (you)` : u.name])),
          more: `${users.length - shown} more`,
          join: `Join ${joinTarget ?? ''}`,
          tap: channel ?? 'Voice',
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
