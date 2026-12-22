import type { Box } from '@vessel-ui/core'

/** Anything placed on a grid: a stable key plus its footprint in ABSOLUTE cells (page = floor(y / rows)). */
export interface GridItem extends Box {
  key: string
  /** Pinned in place: no drag, resize, rotate or ✕, and no other move may push it (core `previewMove`). Still
   * selectable, so its settings can unlock it. */
  locked?: boolean
}

/** What a tile is drawn with: its live state and its size in px. React Native tiles rendered through
 * react-native-web can forward `hover` to `TileStateContext` so their surface lifts to --vsl-s2. */
export interface TileRenderState {
  hover: boolean
  selected: boolean
  width: number
  height: number
}

/** The grid chrome's texts (i18n) — the badges and arrows on a tile, and the landing ghost. English by default. */
export interface GridChromeLabels {
  /** ✕. Default `Remove`. */
  remove?: string
  /** A locked tile's padlock. Default `Locked`. */
  locked?: string
  /** ↻. Default `Rotate`. */
  rotate?: string
  /** ↻ when the turned tile has no room. Default `No room to rotate`. */
  noRoomToRotate?: string
  /** A resize arrow's halves. Defaults `Grow one cell` / `Shrink one cell`. */
  grow?: string
  shrink?: string
  /** The landing ghost of a drag that won't land. Default `No room`. */
  noRoom?: string
}
