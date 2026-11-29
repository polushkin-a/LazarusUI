import { frameTile, KINDS } from '@lazarus-ui/core'
import type { Theme } from '../../theme'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '../Tile'
import type { WidgetBox } from './helpers'

export interface LyricsTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  lines: string[]
  /** The line being sung. */
  idx: number
  /** Tile settings: text size, alignment, lines kept bright around the sung one. */
  size?: 's' | 'm' | 'l'
  align?: 'left' | 'center'
  around?: number
}

const SIZE = { s: 0.85, m: 1, l: 1.2 } as const

/** Spotify Lyrics on the sizing engine (canon «Tile sizing» §04): the sung line bigger, in the middle; the farthest
 * lines leave first when the tile is short. */
export function LyricsTile({ t, box, cell = 74, lines, idx, size, align, around }: LyricsTileProps) {
  const scale = useTileScale()
  const frame = frameTile(KINDS.lyrics, box.width, box.height, {
    scale,
    cell,
    d: {
      lines,
      at: idx,
      size: SIZE[size ?? 'm'],
      ...(align ? { ta: align } : {}),
      ...(around !== undefined ? { near: around } : {}),
    },
  })
  return <SizedTile t={t} box={box} frame={frame} />
}
