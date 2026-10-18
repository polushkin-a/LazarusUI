import type { Box } from '@lazarus-ui/core'

/** Anything placed on a grid: a stable key plus its footprint in ABSOLUTE cells (page = floor(y / rows)). */
export interface GridItem extends Box {
  key: string
}

/** Tactile feedback moments, so the app decides how they feel (haptics, a click sound…). */
export type GridFeedback = 'tap' | 'hold'
