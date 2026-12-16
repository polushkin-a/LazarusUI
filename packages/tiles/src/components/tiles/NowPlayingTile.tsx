import { frameTile, fT, KINDS, type NowPlayingData } from '../../engine'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'

export type NowPlayingControl = 'playpause' | 'prev' | 'next' | 'shuffle' | 'repeat' | 'like'

export interface NowPlayingTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  /** The track (Spotify's sends like / shuffle / repeat, Media's doesn't), or `idle` with the player's name. */
  d: NowPlayingData
  onControl?: (c: NowPlayingControl) => void
  /** −10 s / +10 s (the player takes jumps: `d.skip10`). */
  onJump?: (seconds: -10 | 10) => void
  /** A tap on the progress: seek to `seconds`. */
  onSeek?: (seconds: number) => void
  /** The big tile's volume fader, 0–1. */
  onVolume?: (v: number) => void
}

const TAPS: Record<string, NowPlayingControl> = {
  play: 'playpause',
  prev: 'prev',
  next: 'next',
  shuffle: 'shuffle',
  repeat: 'repeat',
  like: 'like',
}

/**
 * Now Playing on the sizing engine (canon rounds 13–15): the ring at 1×1, the old strip / 4×2 / 2-wide
 * stack where the owner kept them, the big tile (volume, ±10) for Media 3×4+ and Spotify 4×4. Pressed buttons react as
 * the old ones did (SizedTile).
 */
export function NowPlayingTile({ t, box, cell = 74, d, onControl, onJump, onSeek, onVolume }: NowPlayingTileProps) {
  const scale = useTileScale()
  const text = useTileText()
  const frame = frameTile(KINDS.nowPlaying, box.width, box.height, { scale, text, cell, d })
  const tap = (id: string) => {
    if (id === 'back10' || id === 'fwd10') onJump?.(id === 'back10' ? -10 : 10)
    else if (TAPS[id]) onControl?.(TAPS[id])
  }
  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onTap={tap}
      onSeek={(_, v) => d.len > 0 && onSeek?.(Math.round(v * d.len))}
      onFader={(_, v) => onVolume?.(v)}
      labels={{
        play: d.playing ? text.ctrl.pause : text.ctrl.play_arrow,
        prev: text.ctrl.skip_previous,
        next: text.ctrl.skip_next,
        back10: text.ctrl.replay_10,
        fwd10: text.ctrl.forward_10,
        shuffle: text.ctrl.shuffle,
        repeat: d.repeat === 'one' ? text.ctrl.repeat_one : text.ctrl.repeat,
        like: text.ctrl.favorite,
        track: text.seek,
        vol: text.volume,
      }}
      values={{
        ...(d.len > 0
          ? { track: { now: Math.min(1, d.pos / d.len), step: 10 / d.len, text: text.timeOf(fT(d.pos), fT(d.len)) } }
          : {}),
        ...(d.vol !== undefined ? { vol: { text: `${Math.round(d.vol * 100)}%` } } : {}),
      }}
    />
  )
}
