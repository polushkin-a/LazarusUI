import type { Theme } from '@lazarus-ui/native'
import { TRANSPORT_ROW_TILE, type TransportRowData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export interface TransportRowProps extends TransportRowData {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  onPrev?: () => void
  onPlay?: () => void
  onNext?: () => void
}

/**
 * Previous · Play/Pause · Next in one tile (3×1 / 4×1): Now Playing's compact controls on their own, for a player you
 * only drive. A button the player can't use dims and does nothing.
 */
export function TransportRow({ t, box, cell, onPrev, onPlay, onNext, ...d }: TransportRowProps) {
  const tap = (id: string) => {
    if (id === 'prev' && d.canPrev !== false) onPrev?.()
    else if (id === 'next' && d.canNext !== false) onNext?.()
    else if (id === 'play') onPlay?.()
  }
  return <SizedTile t={t} box={box} frame={useWidgetFrame(TRANSPORT_ROW_TILE, box, d, cell)} onTap={tap} />
}
