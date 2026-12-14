import type { Theme } from '@lazarus-ui/native'
import { LYRICS_TILE, type LyricsWidgetData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface LyricsProps extends LyricsWidgetData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/**
 * Spotify "Lyrics" (read-only, synced): every line the same bold size, sung lines dimmed, the current one bright, and
 * the text gliding up to it; a finger can scroll it. With `art` the card takes the song's colours.
 */
export function LyricsWidget({ t, box, cell, ...d }: LyricsProps) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(LYRICS_TILE, box, d, cell)} />
}
