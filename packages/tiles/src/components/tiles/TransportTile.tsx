import type { Theme } from '@lazarus-ui/native'
import { TRANSPORT_TILE, type TransportData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface TransportTileProps extends TransportData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  onPress?: () => void
}

/** One transport button as a whole tile (canon: the paused play button is a circle). */
export function TransportTile({ t, box, cell, onPress, ...d }: TransportTileProps) {
  return (
    <SizedTile
      t={t}
      box={box}
      frame={useWidgetFrame(TRANSPORT_TILE, box, d, cell)}
      onTap={onPress ? () => onPress() : undefined}
    />
  )
}
