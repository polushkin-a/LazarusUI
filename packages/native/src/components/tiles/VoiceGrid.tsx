import { type ReactNode, useState } from 'react'
import { View, Text, Pressable } from 'react-native'
import { Icon } from '../../icons/Icon'
import { FONT, type Theme } from '../../theme'
import type { WidgetBox } from './helpers'
import { Avatar, isDarkBg, surfaceTokens, type VoiceUser } from './voiceGridParts'
import { VoiceGridPopup } from './VoiceGridPopup'
import { useTileSurface } from '../Tile'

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

const ONE_ROW_GAP = 14
const TWO_ROW_GAP = 8

/** Largest avatar (≤ cap) that fits `n` members in a `W×H` flex-wrap at `gap` — so the roster never spills. */
function fitAvatar(n: number, W: number, H: number, gap: number, cap: number): number {
  for (let sz = cap; sz >= 20; sz -= 2) {
    const cols = Math.max(1, Math.floor((W + gap) / (sz + gap)))
    const rows = Math.ceil(n / cols)
    if (rows * sz + (rows - 1) * gap <= H) return sz
  }
  return 20
}

/** The speaking line for the header: "Sasha is speaking", "Sasha and Dmitri are speaking", "3 are speaking". */
function speakingTitle(names: string[]): string {
  if (names.length === 1) return `${names[0]} ${names[0] === 'You' ? 'are' : 'is'} speaking`
  if (names.length === 2) return `${names[0]} and ${names[1]} are speaking`
  return `${names.length} are speaking`
}

export interface VoiceGridProps {
  t: Theme
  box: WidgetBox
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
export function VoiceGrid({ t, box, channel, users = [], joinTarget, onJoin, onUserVolume, step }: VoiceGridProps) {
  const [openId, setOpenId] = useState<string | null>(null)
  const s = surfaceTokens(t, isDarkBg(t.bg))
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

  // ── Roster ── A few members fill the tile with big faces (no empty card); more shrink to fit. The cap only
  // keeps one or two faces from turning into posters; `fitAvatar` picks the largest size that fits.
  const speaking = users.filter((u) => u.speaking).map((u) => (u.self ? 'You' : u.name.split(' ')[0]))
  const n = users.length
  const gap = n > 5 ? TWO_ROW_GAP : ONE_ROW_GAP
  const cap = n === 1 ? 96 : n <= 2 ? 84 : n <= 4 ? 72 : n <= 6 ? 60 : 50
  // Roster area = tile minus padding (20), the 34px header, the roster's 4px top pad — and the speaking ring
  // (4 px outside the face) on every side, so it never touches the tile's edge.
  const avatar = fitAvatar(n, box.width - 28, box.height - 66, gap, cap)

  return (
    <>
      <Shell t={t} box={box}>
        <Header
          t={t}
          icon="graphic_eq"
          title={speaking.length ? speakingTitle(speaking) : (channel ?? '')}
          color={s.ok}
          count={users.length}
        />
        <View
          style={{
            flex: 1,
            minHeight: 0,
            paddingTop: 4,
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignContent: 'center',
            alignItems: 'center',
            justifyContent: 'center',
            gap,
          }}
        >
          {users.map((u) => (
            <Pressable
              key={u.id}
              onPress={() => setOpenId(u.id)}
              accessibilityRole="button"
              accessibilityLabel={u.self ? `${u.name} (you)` : u.name}
            >
              <Avatar
                t={t}
                user={u}
                size={avatar}
                ok={s.ok}
                cardColor={t.s1}
                badge={Math.min(28, Math.max(16, avatar * 0.36))}
                ring={u.speaking ? undefined : { color: 'transparent', width: 0 }}
              />
            </Pressable>
          ))}
        </View>
      </Shell>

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
