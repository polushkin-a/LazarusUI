import { View, Text } from 'react-native'
import type { Theme } from '../../theme'
import { FONT } from '../../theme'
import { Tile } from '../Tile'
import type { WidgetBox } from './helpers'
import { NowPlayingCover } from './NowPlayingCover'
import { NowPlayingTall } from './NowPlayingTall'
import { Art, CtrlBtn, Equalizer, JumpBtn, MONO, Marquee, WaveProgress, fmt } from './nowPlayingParts'

export interface NowPlayingProps {
  t: Theme
  box: WidgetBox
  track: string
  artist: string
  /** Position / length in seconds. */
  pos: number
  len: number
  playing: boolean
  album?: string
  /** Album-art image uri; falls back to the gradient placeholder. */
  art?: string
  shuffle?: boolean
  repeat?: 'off' | 'all' | 'one'
  liked?: boolean
  /** Progress style: the animated wave (default) or a plain 3.2px line. */
  progress?: 'wave' | 'line'
  /** Extra controls the user turned off (the tile setting): their place stays, empty. `art` drops the cover and gives
   * its room to the text (the 1×1 keeps only the progress ring). */
  hide?: ('shuffle' | 'repeat' | 'like' | 'art')[]
  /** Given → −10 s / +10 s buttons beside Prev / Next (not on 1×1 or the narrow 2×4 — no room there). */
  onJump?: (seconds: -10 | 10) => void
  onPlay?: () => void
  onPrev?: () => void
  onNext?: () => void
  onShuffle?: () => void
  onRepeat?: () => void
  onLike?: () => void
  /** The progress bar was tapped (2+ rows tall): seek to `seconds`. */
  onSeek?: (seconds: number) => void
}

/**
 * Spotify "Now Playing" tile. Layouts by footprint: cover (1×1), compact (h=1, marquee title), default (h=2),
 * full (h≥3, with shuffle / repeat / like + album) and tall (2–3 wide, h≥3: NowPlayingTall). v2 design —
 * animated wave progress + equalizer.
 */
export function NowPlayingWidget(p: NowPlayingProps) {
  const { t, box, track, artist, pos, len, playing } = p
  const pct = len > 0 ? (pos / len) * 100 : 0
  const ch = box ? Math.round((box.height + 16) / 90) : 2
  const cw = box ? Math.round((box.width + 16) / 90) : 4
  const status = playing ? 'Playing on PC' : 'Paused'
  const line = p.progress === 'line'
  const seek = p.onSeek && len > 0 ? (f: number) => p.onSeek?.(Math.round(f * len)) : undefined
  const hidden = (k: 'shuffle' | 'repeat' | 'like' | 'art') => !!p.hide?.includes(k)
  const noArt = hidden('art')

  // ── Cover 1×1 ──
  if (cw <= 1 && ch <= 1)
    return <NowPlayingCover t={t} box={box} art={noArt ? undefined : p.art} pos={pos} len={len} playing={playing} />

  // ── Tall 2×4 / 3×4 ──
  if (cw >= 2 && cw <= 3 && ch >= 3) return <NowPlayingTall {...p} pct={pct} status={status} wide={cw >= 3} />

  // ── Compact 4×1 ──
  if (ch <= 1) {
    return (
      <Tile t={t} style={box}>
        <View
          style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, paddingLeft: 15, paddingRight: 8 }}
        >
          {noArt ? null : <Art t={t} size={44} uri={p.art} radius={12} />}
          <View style={{ flex: 1, minWidth: 0, gap: 7 }}>
            <Marquee>
              <Text
                style={{ fontFamily: FONT.uiBold, fontSize: 14.5, fontWeight: '700', letterSpacing: -0.2, color: t.on }}
              >
                {track} <Text style={{ fontWeight: '500', color: t.onVar }}>· {artist}</Text>
              </Text>
            </Marquee>
            <WaveProgress t={t} pct={pct} playing={playing} trackH={3} line={line} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <JumpBtn t={t} by={-10} size={20} diameter={32} onJump={p.onJump} />
            <CtrlBtn
              icon="skip_previous"
              size={21}
              diameter={32}
              radius={16}
              bg="transparent"
              color={t.on}
              onPress={p.onPrev}
            />
            <CtrlBtn
              icon={playing ? 'pause' : 'play_arrow'}
              size={24}
              diameter={44}
              radius={playing ? 12 : 20}
              bg={t.primary}
              color={t.onPrimary}
              onPress={p.onPlay}
            />
            <CtrlBtn
              icon="skip_next"
              size={21}
              diameter={32}
              radius={16}
              bg="transparent"
              color={t.on}
              onPress={p.onNext}
            />
            <JumpBtn t={t} by={10} size={20} diameter={32} onJump={p.onJump} />
          </View>
        </View>
      </Tile>
    )
  }

  // ── Full 4×3 ──
  if (ch >= 3) {
    const likeOn = !!p.liked
    const shufOn = !!p.shuffle
    const repOn = p.repeat && p.repeat !== 'off'
    // Canon art is 132 on the 74-px cell (254 tall); the progress + transport under it take 124, so a shorter
    // tile (a smaller cell — e.g. 69 in landscape) shrinks the art, and the title drops to one line.
    const art = Math.max(72, Math.min(132, Math.floor(box.height - 124)))
    const tight = art < 126
    return (
      <Tile t={t} style={box}>
        <View style={{ flex: 1, padding: 12, gap: 10 }}>
          <View style={{ flexDirection: 'row', gap: 14, height: art }}>
            {noArt ? null : <Art t={t} size={art} uri={p.art} />}
            <View style={{ flex: 1, minWidth: 0, paddingTop: tight ? 0 : 4 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                {playing ? <Equalizer color={t.ok} /> : null}
                <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar }}>{status}</Text>
              </View>
              <Text
                numberOfLines={tight ? 1 : 2}
                style={{
                  fontFamily: FONT.uiBold,
                  fontSize: 19,
                  fontWeight: '700',
                  letterSpacing: -0.5,
                  marginTop: 6,
                  color: t.on,
                }}
              >
                {track}
              </Text>
              <Text numberOfLines={1} style={{ fontSize: 14, color: t.onVar, marginTop: 2 }}>
                {artist}
              </Text>
              <View style={{ flex: 1 }} />
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                <Text numberOfLines={1} style={{ flex: 1, fontSize: 12, color: t.onVar }}>
                  {p.album ?? ''}
                </Text>
                {hidden('like') ? null : (
                  <CtrlBtn
                    icon="favorite"
                    size={21}
                    diameter={40}
                    radius={likeOn ? 14 : 20}
                    bg={likeOn ? t.critC : 'transparent'}
                    color={likeOn ? t.crit : t.onVar}
                    onPress={p.onLike}
                  />
                )}
              </View>
            </View>
          </View>
          <View>
            <WaveProgress t={t} pct={pct} playing={playing} trackH={4} line={line} onSeek={seek} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
              <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(pos)}</Text>
              <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(len)}</Text>
            </View>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {/* A hidden control keeps its place — unless the jumps take the row's room. */}
            {hidden('shuffle') ? (
              p.onJump ? null : (
                <View style={{ width: 40 }} />
              )
            ) : (
              <CtrlBtn
                icon="shuffle"
                size={21}
                diameter={40}
                radius={shufOn ? 14 : 20}
                bg={shufOn ? t.pc : 'transparent'}
                color={shufOn ? t.onPc : t.onVar}
                onPress={p.onShuffle}
              />
            )}
            <JumpBtn t={t} by={-10} size={22} diameter={40} onJump={p.onJump} />
            <CtrlBtn
              icon="skip_previous"
              size={24}
              diameter={44}
              radius={22}
              bg={t.s2}
              color={t.on}
              onPress={p.onPrev}
            />
            <CtrlBtn
              icon={playing ? 'pause' : 'play_arrow'}
              size={28}
              diameter={52}
              radius={playing ? 16 : 26}
              bg={t.primary}
              color={t.onPrimary}
              onPress={p.onPlay}
            />
            <CtrlBtn icon="skip_next" size={24} diameter={44} radius={22} bg={t.s2} color={t.on} onPress={p.onNext} />
            <JumpBtn t={t} by={10} size={22} diameter={40} onJump={p.onJump} />
            {hidden('repeat') ? (
              p.onJump ? null : (
                <View style={{ width: 40 }} />
              )
            ) : (
              <CtrlBtn
                icon={p.repeat === 'one' ? 'repeat_one' : 'repeat'}
                size={21}
                diameter={40}
                radius={repOn ? 14 : 20}
                bg={repOn ? t.pc : 'transparent'}
                color={repOn ? t.onPc : t.onVar}
                onPress={p.onRepeat}
              />
            )}
          </View>
        </View>
      </Tile>
    )
  }

  // ── Default 4×2 ── (art fills the height: 144 on the 74-px cell, less on a smaller one)
  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, flexDirection: 'row', gap: 14, padding: 10 }}>
        {noArt ? null : <Art t={t} size={Math.min(144, Math.floor(box.height - 20))} uri={p.art} />}
        <View style={{ flex: 1, minWidth: 0, paddingTop: 2, paddingRight: 4 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {playing ? <Equalizer color={t.ok} /> : null}
            <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar }}>{status}</Text>
          </View>
          <Text
            numberOfLines={1}
            style={{
              fontFamily: FONT.uiBold,
              fontSize: 17,
              fontWeight: '700',
              letterSpacing: -0.4,
              marginTop: 2,
              color: t.on,
            }}
          >
            {track}
          </Text>
          <Text numberOfLines={1} style={{ fontSize: 13.5, color: t.onVar }}>
            {artist}
          </Text>
          <View style={{ flex: 1 }} />
          <WaveProgress t={t} pct={pct} playing={playing} line={line} onSeek={seek} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 1 }}>
            <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(pos)}</Text>
            <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(len)}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 3 }}>
            <JumpBtn t={t} by={-10} size={22} diameter={40} onJump={p.onJump} />
            <CtrlBtn
              icon="skip_previous"
              size={22}
              diameter={40}
              radius={20}
              bg={t.s2}
              color={t.on}
              onPress={p.onPrev}
            />
            <CtrlBtn
              icon={playing ? 'pause' : 'play_arrow'}
              size={24}
              diameter={44}
              radius={playing ? 14 : 22}
              bg={t.primary}
              color={t.onPrimary}
              onPress={p.onPlay}
            />
            <CtrlBtn icon="skip_next" size={22} diameter={40} radius={20} bg={t.s2} color={t.on} onPress={p.onNext} />
            <JumpBtn t={t} by={10} size={22} diameter={40} onJump={p.onJump} />
          </View>
        </View>
      </View>
    </Tile>
  )
}
