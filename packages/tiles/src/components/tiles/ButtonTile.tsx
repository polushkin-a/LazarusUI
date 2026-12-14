import type { Theme } from '@lazarus-ui/native'
import { BUTTON_TILE, type ButtonTileData, svgFromDataUri } from '../../engine'
import { SizedTile } from '../SizedTile'
import { useWidgetFrame } from '../useWidgetFrame'
import type { WidgetBox } from './helpers'

export type { ButtonTileData, ButtonTone } from '../../engine'

export interface ButtonTileProps {
  t: Theme
  box: WidgetBox
  /** The grid cell, px. */
  cell?: number
  /** Text / glyph colour of the plain text layout (default --on). */
  color?: string
  /** The user's name for the tile: a small caption alongside the content. */
  displayName?: string
  /** What the tile shows — see `ButtonTileData`. */
  data?: ButtonTileData
  /** A rendered face (data URI or URL); SVG data URIs are drawn as vectors. Full-bleed unless `data.imagePad`. */
  image?: string
  /** The main line when `data.primary` is absent. */
  title?: string
  onPress?: () => void
}

/** A button tile (canon isBtn / isRow): a glyph over a label in its tone, an icon-chip row, a picture or a text tile. */
export function ButtonTile({ t, box, cell, color, displayName, data, image, title, onPress }: ButtonTileProps) {
  const d = data ?? {}
  const svg = image && !d.imagePad ? svgFromDataUri(image) : null
  const frame = useWidgetFrame(BUTTON_TILE, box, { d, image, svg, displayName, title, color }, cell)
  return <SizedTile t={t} box={box} frame={frame} onTap={onPress ? () => onPress() : undefined} />
}
