/**
 * Adaptive tile content (docs/design/TILE_SIZING.md §2): a tile picks its layout and scale from its real box in
 * px, not from its w×h in cells. The engine lives in ./tileSizing (`frameTile`); this is the box classification
 * shared with it.
 */

/** Below this a layout's text falls under the 11 px floor. */
export const MIN_SCALE = 0.8

export type Shape = 'square' | 'wide' | 'strip' | 'tall' | 'column'

/** Aspect thresholds (canon): up to 1.4 counts as square, past 2.75 as a strip (or a column, upright). */
const SQUARE = 1.4
const STRIP = 2.75

export function shapeOf(w: number, h: number): Shape {
  const r = w / h
  if (r > STRIP) return 'strip'
  if (r > SQUARE) return 'wide'
  if (r >= 1 / SQUARE) return 'square'
  if (r >= 1 / STRIP) return 'tall'
  return 'column'
}
