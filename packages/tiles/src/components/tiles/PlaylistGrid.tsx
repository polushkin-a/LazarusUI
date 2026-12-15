import type { Theme } from '@lazarus-ui/native'
import { useEffect, useRef, useState } from 'react'
import { PLAYLIST_TILE, type PlaylistData } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export type { PlaylistItem } from '../../engine'

export interface PlaylistGridProps extends Omit<PlaylistData, 'page' | 'starting' | 'pageWait'> {
  t: Theme
  box: WidgetBox
  /** A cover was pressed: start that playlist. */
  onPick?: (index: number) => void
  /** A cover was held (Steam Library: close the running game). Unset, a hold is just a press. */
  onHold?: (index: number) => void
  /** The "Show my playlists · Tap to allow" tile was pressed. */
  onAllow?: () => void
}

/**
 * The user's playlists as a tap-to-play wall of covers (canon "Block - Spotify Playlists - Queue"). Pages slide under a
 * finger (claimed from the dashboard pager) with dots under the grid (a "3/38" counter on a 1-cell-thick tile) that
 * are click targets on the PC, where the wheel also turns pages.
 */
export function PlaylistGrid({ t, box, onPick, onHold, onAllow, ...d }: PlaylistGridProps) {
  const [page, setPage] = useState(0)
  // Pressed and released: spin until Spotify reports the list playing (or give up after 6 s).
  const [starting, setStarting] = useState<string | null>(null)
  useEffect(() => {
    if (!starting) return
    if (starting === d.playingId) return setStarting(null)
    const tm = setTimeout(() => setStarting(null), 6000)
    return () => clearTimeout(tm)
  }, [starting, d.playingId])
  const frame = useWidgetFrame(PLAYLIST_TILE, box, { ...d, page, starting })
  const items = useRef(d.items)
  items.current = d.items
  const indexOf = (id: string) => Number(id.split(':')[1])
  const onTap = (id: string) => {
    if (id === 'allow') return onAllow?.()
    if (id.startsWith('page:')) return setPage(indexOf(id))
    const i = indexOf(id)
    setStarting(items.current[i]?.id ?? String(i))
    onPick?.(i)
  }
  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onTap={onTap}
      onHold={onHold ? (id) => id.startsWith('pick:') && onHold(indexOf(id)) : undefined}
    />
  )
}
