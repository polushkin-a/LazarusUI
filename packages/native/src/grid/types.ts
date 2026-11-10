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
