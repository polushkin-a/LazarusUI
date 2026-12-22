import type { Box } from '@lazarus-ui/core'

/** Anything placed on a grid: a stable key plus its footprint in ABSOLUTE cells (page = floor(y / rows)). */
export interface GridItem extends Box {
  key: string
  /** Pinned in place: no drag, resize, rotate or ✕ in edit mode, and no other move may push it (core
   * `previewMove`). Still selectable, so its settings can unlock it. */
  locked?: boolean
}

/** Tactile feedback moments, so the app decides how they feel (haptics, a click sound…). */
export type GridFeedback = 'tap' | 'hold'

/** The grid's texts (i18n): the ✕ and ↻ names, the landing ghost, and what a screen reader hears and offers on a tile.
 * English by default. */
export interface GridChromeLabels {
  /** ✕'s accessible name. Default `Remove tile`. */
  remove?: string
  /** ↻'s accessible name. Default `Rotate tile`. */
  rotate?: string
  /** The ghost of a move or resize that won't fit. Default `No room`. */
  noRoom?: string
  /** The resize ghost of a size the tile doesn't come in (`size` reads like `2×1`). Default `2×1 not supported`. */
  notSupported?: (size: string) => string
  /** A locked tile's padlock. Default `Locked`. */
  locked?: string
  /** A tile's name in edit mode (its own text names it in view mode). Default `<key>, <w>×<h>`. */
  tile?: (key: string, size: string) => string
  /** Screen-reader actions of a tile. Defaults `Move left`, `Move right`, `Move up`, `Move down`. */
  moveLeft?: string
  moveRight?: string
  moveUp?: string
  moveDown?: string
  /** Defaults `Move to next page`, `Move to previous page`. */
  nextPage?: string
  previousPage?: string
  /** Defaults `Make wider`, `Make narrower`, `Make taller`, `Make shorter`. */
  wider?: string
  narrower?: string
  taller?: string
  shorter?: string
  /** View mode. Defaults `Long press`, `Double tap`. */
  longPress?: string
  doubleTap?: string
  /** Where a moved tile is now, announced (1-based). Default `Column 1, row 2, page 1`. */
  at?: (col: number, row: number, page: number) => string
}
