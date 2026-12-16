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

/** The grid chrome's texts (i18n): the ✕ and ↻ names and the landing ghost. English by default. */
export interface GridChromeLabels {
  /** ✕'s accessible name. Default `Remove tile`. */
  remove?: string
  /** ↻'s accessible name. Default `Rotate tile`. */
  rotate?: string
  /** The ghost of a move or resize that won't fit. Default `No room`. */
  noRoom?: string
  /** The resize ghost of a size the tile doesn't come in (`size` reads like `2×1`). Default `2×1 not supported`. */
  notSupported?: (size: string) => string
}
