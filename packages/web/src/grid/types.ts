import type { Box } from '@unspoken/vessel-ui-core'

/** Anything placed on a grid: a stable key plus its footprint in ABSOLUTE cells (page = floor(y / rows)). */
export interface GridItem extends Box {
  key: string
  /** What a screen reader calls the tile. Default: its `key`. */
  name?: string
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
