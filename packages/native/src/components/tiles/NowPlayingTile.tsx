import { frameTile, KINDS, type NowPlayingData } from '@lazarus-ui/core'
import type { Theme } from '../../theme'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '../Tile'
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
 * Now Playing on the sizing engine (canon rounds 13–15, TILE_SIZING §8): the ring at 1×1, the old strip / 4×2 / 2-wide
 * stack where the owner kept them, the big tile (volume, ±10) for Media 3×4+ and Spotify 4×4. Pressed buttons react as
 * the old ones did (SizedTile).
 */
export function NowPlayingTile({ t, box, cell = 74, d, onControl, onJump, onSeek, onVolume }: NowPlayingTileProps) {
  const scale = useTileScale()
  const frame = frameTile(KINDS.nowPlaying, box.width, box.height, { scale, cell, d })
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
        play: d.playing ? 'Pause' : 'Play',
        prev: 'Previous',
        next: 'Next',
        back10: 'Back 10 seconds',
        fwd10: 'Forward 10 seconds',
        shuffle: 'Shuffle',
        repeat: d.repeat === 'one' ? 'Repeat one' : 'Repeat',
        like: 'Like',
        track: 'Seek',
      }}
    />
  )
}
