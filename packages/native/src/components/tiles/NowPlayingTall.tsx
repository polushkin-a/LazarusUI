import { useState } from 'react'
import { Text, View } from 'react-native'
import { FONT } from '../../theme'
import { Tile } from '../Tile'
import { Art, CtrlBtn, Equalizer, JumpBtn, MONO, WaveProgress, fmt } from './nowPlayingParts'
import type { NowPlayingProps } from './NowPlayingWidget'

const PAD = 12
// First-paint guess of everything under the cover (status + title + artist, progress + times, transport, gaps);
// after layout the cover takes exactly the room that's left, whatever the fonts render at.
const BELOW = 206

/**
 * Now Playing standing up (2×4, 3×4 — any footprint narrower than 4 and at least 3 tall), like a phone's own
 * player: the cover on top, as big as the rest leaves room for, then the song, the progress and the transport.
 * 3 cells wide adds shuffle / repeat around it and the like heart beside the title. The text and controls keep
 * their size; the cover gives way, so the transport never runs off the bottom on a small cell.
 */
export function NowPlayingTall(p: NowPlayingProps & { pct: number; status: string; wide: boolean }) {
  const { t, box, track, artist, pos, len, playing, pct, status, wide } = p
  const [room, setRoom] = useState(0) // the measured height left for the cover
  const art = Math.max(48, Math.floor(Math.min(box.width - 2 * PAD, room || box.height - BELOW)))
  const likeOn = !!p.liked
  const shufOn = !!p.shuffle
  const repOn = p.repeat && p.repeat !== 'off'
  return (
    <Tile t={t} style={box}>
      <View style={{ flex: 1, padding: PAD, gap: 10 }}>
        <View
          onLayout={(e) => setRoom(e.nativeEvent.layout.height)}
          style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          {p.hide?.includes('art') ? null : <Art t={t} size={art} uri={p.art} />}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {playing ? <Equalizer color={t.ok} /> : null}
              <Text style={{ fontSize: 12, fontWeight: '600', color: t.onVar }}>{status}</Text>
            </View>
            <Text
              numberOfLines={1}
              style={{
                fontFamily: FONT.uiBold,
                fontSize: wide ? 18 : 16,
                fontWeight: '700',
                letterSpacing: -0.4,
                marginTop: 3,
                color: t.on,
              }}
            >
              {track}
            </Text>
            <Text numberOfLines={1} style={{ fontSize: 13.5, color: t.onVar }}>
              {artist}
            </Text>
          </View>
          {wide && !p.hide?.includes('like') ? (
            <CtrlBtn
              icon="favorite"
              size={21}
              diameter={40}
              radius={likeOn ? 14 : 20}
              bg={likeOn ? t.critC : 'transparent'}
              color={likeOn ? t.crit : t.onVar}
              onPress={p.onLike}
            />
          ) : null}
        </View>
        <View>
          <WaveProgress
            t={t}
            pct={pct}
            playing={playing}
            trackH={4}
            line={p.progress === 'line'}
            onSeek={p.onSeek && len > 0 ? (f) => p.onSeek?.(Math.round(f * len)) : undefined}
          />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
            <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(pos)}</Text>
            <Text style={{ fontFamily: MONO, fontSize: 11, color: t.onVar }}>{fmt(len)}</Text>
          </View>
        </View>
        {/* Smaller than the 4×3 row's buttons, spread evenly — air around each in the narrow column. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-evenly' }}>
          {wide && !p.hide?.includes('shuffle') ? (
            <CtrlBtn
              icon="shuffle"
              size={18}
              diameter={32}
              radius={shufOn ? 11 : 16}
              bg={shufOn ? t.pc : 'transparent'}
              color={shufOn ? t.onPc : t.onVar}
              onPress={p.onShuffle}
            />
          ) : null}
          {wide ? <JumpBtn t={t} by={-10} size={18} diameter={32} onJump={p.onJump} /> : null}
          <CtrlBtn icon="skip_previous" size={20} diameter={36} radius={18} bg={t.s2} color={t.on} onPress={p.onPrev} />
          <CtrlBtn
            icon={playing ? 'pause' : 'play_arrow'}
            size={24}
            diameter={44}
            radius={playing ? 14 : 22}
            bg={t.primary}
            color={t.onPrimary}
            onPress={p.onPlay}
          />
          <CtrlBtn icon="skip_next" size={20} diameter={36} radius={18} bg={t.s2} color={t.on} onPress={p.onNext} />
          {wide ? <JumpBtn t={t} by={10} size={18} diameter={32} onJump={p.onJump} /> : null}
          {wide && !p.hide?.includes('repeat') ? (
            <CtrlBtn
              icon={p.repeat === 'one' ? 'repeat_one' : 'repeat'}
              size={18}
              diameter={32}
              radius={repOn ? 11 : 16}
              bg={repOn ? t.pc : 'transparent'}
              color={repOn ? t.onPc : t.onVar}
              onPress={p.onRepeat}
            />
          ) : null}
        </View>
      </View>
    </Tile>
  )
}
