import { frameTile, KINDS } from '../../engine'
import { useState } from 'react'
import type { Theme } from '@lazarus-ui/native'
import { SizedTile } from '../SizedTile'
import { useTileScale } from '@lazarus-ui/native'
import { useTileText } from '../text'
import type { WidgetBox } from './helpers'

export interface ScenesTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px — the tile's radius and layout follow it. */
  cell?: number
  scenes: string[]
  /** The scene on air, and the one in preview (Studio Mode). */
  live?: string | null
  preview?: string | null
  /** A scene tapped (switch / preview it). */
  onPick?: (scene: string) => void
}

/**
 * OBS scenes (canon «Tile sizing» §03, the Scenes kind): plates as wide as the names need, the scene on air filled,
 * the one in preview outlined; more scenes than fit page (tap the dots). The paging is this device's own.
 */
export function ScenesTile({ t, box, cell = 74, scenes, live, preview, onPick }: ScenesTileProps) {
  const scale = useTileScale()
  const text = useTileText()
  const [page, setPage] = useState(0)
  const frame = frameTile(KINDS.scenes, box.width, box.height, {
    scale,
    text,
    cell,
    d: {
      scenes,
      live: live ? scenes.indexOf(live) : -1,
      ...(preview ? { preview: scenes.indexOf(preview) } : {}),
      page,
    },
  })
  return (
    <SizedTile
      t={t}
      box={box}
      frame={frame}
      onTap={(id) => (id === 'page' ? setPage((p) => p + 1) : scenes[Number(id)] && onPick?.(scenes[Number(id)]))}
    />
  )
}
