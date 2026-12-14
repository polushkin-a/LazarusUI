import type { Theme } from '@lazarus-ui/native'
import { useEffect, useState } from 'react'
import { QUEUE_TILE, type QueueData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export type { QueueItem } from '../../engine'

export interface QueueProps extends Omit<QueueData, 'pending' | 'pickable'> {
  t: Theme
  box: WidgetBox
  /** The grid cell, px: the footprint (next song / list / strip) is read back from the box at it. */
  cell?: number
  /** A queued song was tapped (its index in `items`): jump to it. The song spins until `now` changes. */
  onPick?: (index: number) => void
}

/**
 * Spotify "Queue" (canon "Block - Spotify Playlists - Queue"): the song playing now on a tonal card, then "Up next" and
 * the next songs: a list standing, a strip of covers lying down, the next song alone below 2×2. Tapping a queued song
 * jumps to it (`onPick`): the one departure from canon, which drew the queue read-only.
 */
export function QueueWidget({ t, box, cell, onPick, ...d }: QueueProps) {
  // The tapped song spins until the song playing changes (or 8 s pass).
  const [pending, setPending] = useState<number | null>(null)
  const nowTitle = d.now?.title
  useEffect(() => setPending(null), [nowTitle])
  useEffect(() => {
    if (pending == null) return
    const tm = setTimeout(() => setPending(null), 8000)
    return () => clearTimeout(tm)
  }, [pending])
  const frame = useWidgetFrame(QUEUE_TILE, box, { ...d, pending, pickable: !!onPick }, cell)
  const onTap = (id: string) => {
    const i = Number(id.split(':')[1])
    if (!onPick || Number.isNaN(i)) return
    setPending(i)
    onPick(i)
  }
  return <SizedTile t={t} box={box} frame={frame} onTap={onPick ? onTap : undefined} />
}
