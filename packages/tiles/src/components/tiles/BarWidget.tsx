import type { Theme } from '@lazarus-ui/native'
import { BAR_TILE, type BarData } from '../../engine'
import { useWidgetFrame } from '../useWidgetFrame'
import { SizedTile } from '../SizedTile'
import type { WidgetBox } from './helpers'

export { markAt } from '../../engine'

export interface BarWidgetProps extends BarData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/**
 * A fill bar: the label and value over an 8-px track at one cell tall; from two tall the "tall bar" — the label, a big
 * value and a 16-px bar with its detent; one column wide, the inline bar turned on its side. Drawn by `BAR_TILE`.
 */
export function BarWidget({ t, box, cell, ...d }: BarWidgetProps) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(BAR_TILE, box, d, cell)} />
}
