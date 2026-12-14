import type { Theme } from '@lazarus-ui/native'
import { LAUNCH_TILE, type LaunchData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export type { ActionTileState, LaunchSpec } from '../../engine'

export interface LaunchWidgetProps extends LaunchData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  onPress?: () => void
}

/** An action tile: its glyph (or the app's icon) and name, stacked, side by side or big — by its footprint. */
export function LaunchWidget({ t, box, cell, onPress, ...d }: LaunchWidgetProps) {
  return (
    <SizedTile
      t={t}
      box={box}
      frame={useWidgetFrame(LAUNCH_TILE, box, d, cell)}
      onTap={onPress ? () => onPress() : undefined}
    />
  )
}
