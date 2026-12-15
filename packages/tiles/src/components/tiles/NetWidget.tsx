import { frameTile, KINDS } from '../../engine'
import { useLayoutEffect, useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'

/** One direction of the link: its reading already scaled to `unit` ("12.4" MB/s). */
export interface NetRate {
  value: number | null
  unit: string
  digits: number
}

export interface NetWidgetProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  label: string
  down: NetRate
  up: NetRate
  /** Recent raw readings of each direction: drawn as two lines on a big tile (one scale for both). */
  hd?: number[]
  hu?: number[]
}

/**
 * Network traffic tile on the sizing engine (canon round 15 `netB`): download (--primary) and upload (--tertiary),
 * each an arrow · value · unit; 1-wide small and centred, N×1 right-aligned under the label, 2×2 up big at the foot
 * with both histories from 230 tall. The type fits the widest reading the tile has shown, so a value gaining a digit
 * doesn't resize it every tick.
 */
export function NetWidget({ t, box, cell = 74, label, down, up, hd, hu }: NetWidgetProps) {
  const scale = useTileScale()
  const text = useTileText()
  const reading = (r: NetRate) => (r.value === null ? text.noValue : r.value.toFixed(r.digits))
  // The widest reading so far, per unit and precision (another unit, digits or "no reading" mark starts over: never
  // sized for an old width), counted from committed renders only (one React throws away changes nothing).
  const of = JSON.stringify([down.unit, down.digits, up.unit, up.digits, text.noValue])
  const chars = Math.max(reading(down).length, reading(up).length)
  const [widest, setWidest] = useState({ of, n: chars })
  const wide = widest.of === of ? Math.max(widest.n, chars) : chars
  useLayoutEffect(() => {
    if (widest.of !== of || widest.n !== wide) setWidest({ of, n: wide })
  }, [of, wide, widest])
  const top = Math.max(1e-9, ...(hd ?? []), ...(hu ?? []))
  const d = {
    label,
    down: reading(down),
    du: down.unit,
    up: reading(up),
    uu: up.unit,
    wide,
    ...(hd && hu ? { hd: hd.map((v) => v / top), hu: hu.map((v) => v / top) } : {}),
  }
  return <SizedTile t={t} box={box} frame={frameTile(KINDS.net, box.width, box.height, { scale, text, cell, d })} />
}
