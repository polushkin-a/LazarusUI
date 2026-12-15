import { useRef } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { VALUE_TILE, type ValueData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useTileText } from '../text'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface ValueWidgetProps extends Omit<ValueData, 'chars'> {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/**
 * A number with its unit (canon isMetric / isFps): the label over the value at 1 wide, label and value side by side at
 * N×1, and from 2×2 a big value with a sparkline of the recent readings and a secondary row. Drawn by `VALUE_TILE`.
 */
export function ValueWidget({ t, box, cell, ...d }: ValueWidgetProps) {
  const text = useTileText()
  // Fitted to the widest reading so far: a live value crossing a digit doesn't resize on every tick. Another reading
  // (label, digits or unit changed) or other words (the "no reading" mark) start over: never sized for an old width.
  const widest = useRef({ of: '', n: 0 })
  const of = JSON.stringify([d.label, d.digits, d.unit, text.noValue])
  if (widest.current.of !== of) widest.current = { of, n: 0 }
  const chars = (d.value === null ? text.noValue : d.value.toFixed(d.digits ?? 0)).length
  widest.current.n = Math.max(widest.current.n, chars)
  return <SizedTile t={t} box={box} frame={useWidgetFrame(VALUE_TILE, box, { ...d, chars: widest.current.n }, cell)} />
}
