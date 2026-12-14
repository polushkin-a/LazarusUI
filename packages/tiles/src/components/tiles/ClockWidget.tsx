import { frameTile, KINDS } from '../../engine'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'

export interface ClockWidgetProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  /** "21:41" — the caller owns the time; the tile owns the type size (hours over minutes on a column). */
  time?: string
  /** 12-hour marker, drawn small after the time ("PM"); omit in 24-hour mode. */
  ampm?: string | null
  date?: string | null
  /** An analog face instead of the digits: hours (0–23), minutes and optional seconds (a second hand). */
  analog?: { h: number; m: number; s?: number } | null
}

/** Clock tile on the sizing engine (canon round 15 `clockB`): the time fitted to the tile, the date from 100 tall or
 * 200 wide, or an analog face. */
export function ClockWidget({ t, box, cell = 74, time = '--:--', ampm, date, analog }: ClockWidgetProps) {
  const scale = useTileScale()
  const text = useTileText()
  const d = { time, ...(ampm ? { ampm } : {}), ...(date ? { date } : {}), ...(analog ? { analog } : {}) }
  return <SizedTile t={t} box={box} frame={frameTile(KINDS.clock, box.width, box.height, { scale, text, cell, d })} />
}
