import type { Theme } from '@lazarus-ui/native'
import { GRAPH_TILE, type GraphData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface GraphWidgetProps extends GraphData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/** A time-series chart (canon isGraph): label and value, the trace with its axis and budget line, the sub labels. */
export function GraphWidget({ t, box, cell, ...d }: GraphWidgetProps) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(GRAPH_TILE, box, d, cell)} />
}
