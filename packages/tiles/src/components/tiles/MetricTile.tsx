import { KINDS, frameTile, type MetricData } from '../../engine'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'

export interface MetricTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  viz: 'value' | 'graph' | 'bar' | 'speedo'
  data: MetricData
  /** Over its critical limit: the crit-c fill and the alert ring (canon "Alert"). */
  alert?: boolean
}

/** A metric tile (canon «Tile sizing» §02): Value, Graph, Bar or Speedometer, laid out for its box by the engine. */
export function MetricTile({ t, box, cell = 74, viz, data, alert }: MetricTileProps) {
  const scale = useTileScale()
  const text = useTileText()
  const frame = frameTile(KINDS[viz], box.width, box.height, { scale, text, cell, d: data })
  return <SizedTile t={t} box={box} frame={frame} tint={alert ? t.critC : undefined} />
}
