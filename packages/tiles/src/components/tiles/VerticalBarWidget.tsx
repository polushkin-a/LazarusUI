import type { Theme } from '@lazarus-ui/native'
import { type BarData, VBAR_TILE } from '../../engine'
import { useWidgetFrame } from '../useWidgetFrame'
import { SizedTile } from '../SizedTile'
import type { WidgetBox } from './helpers'

export interface VerticalBarWidgetProps extends BarData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/** A vertical fill column (canon isVbar): the label on top, a 22-px rounded track, the value and unit under it. */
export function VerticalBarWidget({ t, box, cell, ...d }: VerticalBarWidgetProps) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(VBAR_TILE, box, d, cell)} />
}
