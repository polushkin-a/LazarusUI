import { type CoverMark, frameTile, KINDS, type Playlist } from '../../engine'
import { useEffect, useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { PlaylistItem } from './PlaylistGrid'
import type { WidgetBox } from './helpers'

/** A started list wears the playing badge at once; it waits this long for the player to confirm. */
const START_MS = 6000

export interface CoversTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  items: PlaylistItem[]
  /** The item playing / running now (its `id`): the badge. */
  playingId?: string
  /** Cover height ÷ width (Steam's portrait art 1.5); default square. */
  aspect?: number
  onPick?: (i: number) => void
  /** Long press on a cover (Steam: close a running game / open its page). */
  onHold?: (i: number) => void
  /** Tile setting «Mosaic» (canon round 16): covers 1–3 units by a per-item hash instead of the even grid. */
  mosaic?: boolean
}

/** A stable hue from a name, for covers without art. */
const hueOf = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7)

/** An item's marks: Spotify's specials, a Steam game running / downloading / not installed. */
function markOf(it: PlaylistItem): CoverMark | undefined {
  const m: CoverMark = {
    ...(it.special ? { sp: it.special } : {}),
    ...(it.game?.running ? { g: 'play_arrow' } : {}),
    ...(it.game?.off ? { dim: true } : {}),
    ...(it.game?.dl !== undefined ? { pct: it.game.dl / 100 } : {}),
  }
  return Object.keys(m).length ? m : undefined
}

/**
 * A wall of covers on the sizing engine (canon rounds 13–16): Spotify playlists as the old wall (a cover per cell,
 * names inside from 90 / under from 120, or the mosaic) and the Steam Library (2:3 capsules, names under from 88). The paging and the "just started" badge are this device's own.
 */
export function CoversTile({ t, box, cell = 74, items, playingId, aspect, onPick, onHold, mosaic }: CoversTileProps) {
  const scale = useTileScale()
  const text = useTileText()
  const [page, setPage] = useState(0)
  const [starting, setStarting] = useState<string | null>(null)
  useEffect(() => {
    if (!starting) return
    if (starting === playingId) return setStarting(null)
    const tm = setTimeout(() => setStarting(null), START_MS)
    return () => clearTimeout(tm)
  }, [starting, playingId])
  const now = starting ?? playingId
  const at = items.findIndex((it, i) => (it.id ?? String(i)) === now)
  const frame = frameTile(KINDS.playlists, box.width, box.height, {
    scale,
    text,
    cell,
    d: {
      items: items.map((it): Playlist => [it.title, hueOf(it.title), it.cover, markOf(it)]),
      ...(aspect ? { aspect } : {}),
      ...(at >= 0 ? { playing: at } : {}),
      ...(mosaic ? { mosaic } : {}),
      page,
    },
  })
  const pick = (id: string) => {
    if (id === 'page') return setPage((p) => p + 1)
    const i = Number(id)
    if (!items[i]) return
    setStarting(items[i].id ?? String(i))
    onPick?.(i)
  }
  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onTap={pick}
      labels={Object.fromEntries(items.map((it, i) => [String(i), it.title]))}
      onHold={onHold ? (id) => id !== 'page' && items[Number(id)] && onHold(Number(id)) : undefined}
    />
  )
}
