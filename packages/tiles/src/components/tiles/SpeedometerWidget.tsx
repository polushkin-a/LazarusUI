import type { Theme } from '@lazarus-ui/native'
import { GAUGE_TILE, type GaugeData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface SpeedometerWidgetProps extends GaugeData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
}

/** A radial gauge (canon isGauge): a 270° arc with the value inside and the label under it; inline on a short tile. */
export function SpeedometerWidget({ t, box, cell, ...d }: SpeedometerWidgetProps) {
  return <SizedTile t={t} box={box} frame={useWidgetFrame(GAUGE_TILE, box, d, cell)} />
}
