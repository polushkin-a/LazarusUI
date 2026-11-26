/**
 * Adaptive tile content (docs/design/TILE_SIZING.md §2): a tile picks its layout and scale from its real box in
 * px, not from its w×h in cells — the way Android 12 responsive widgets do. Each layout is drawn 1:1 for a design
 * box W0×H0; in a box W×H it is scaled by s = min(W/W0, H/H0). The richest layout of the box's shape that stays at
 * s ≥ MIN_SCALE wins (below it text drops under 11 px). There is no upper cap: with nothing richer, the simple
 * layout just grows.
 */

/** Below this a layout's text falls under the 11 px floor. */
export const MIN_SCALE = 0.8

export type Shape = 'square' | 'wide' | 'strip' | 'tall' | 'column'

/** Aspect thresholds: up to 1.4 counts as square, past 2.75 as a strip (or a column, upright). */
const SQUARE = 1.4
const STRIP = 2.75

export function shapeOf(w: number, h: number): Shape {
  const r = w / h
  if (r >= STRIP) return 'strip'
  if (r >= SQUARE) return 'wide'
  if (r > 1 / SQUARE) return 'square'
  if (r > 1 / STRIP) return 'tall'
  return 'column'
}

export interface TileLayout<Id extends string = string> {
  id: Id
  /** The design box, px. */
  w0: number
  h0: number
}

export interface Fit<Id extends string = string> {
  layout: TileLayout<Id>
  /** Multiply every font, icon, padding and stroke by this. */
  s: number
}

/**
 * The layout for a `w`×`h` px box. `layouts` go simplest → richest. Layouts of the box's own shape are tried
 * first; if none of them fits, any shape (a square layout centred in a strip beats a blocked tile). `scale` is
 * the fixed scale of a tile with "Адаптивный размер" off: a layout then fits only if it is no bigger than the box
 * at that scale. Null = nothing fits — the tile is blocked (§4).
 */
export function pickLayout<Id extends string>(
  layouts: readonly TileLayout<Id>[],
  w: number,
  h: number,
  scale?: number,
): Fit<Id> | null {
  const fit = (l: TileLayout<Id>): Fit<Id> | null => {
    const s = scale ?? Math.min(w / l.w0, h / l.h0)
    if (s < MIN_SCALE && scale === undefined) return null
    return l.w0 * s <= w + 0.5 && l.h0 * s <= h + 0.5 ? { layout: l, s } : null
  }
  const richest = (ls: readonly TileLayout<Id>[]) => {
    for (let i = ls.length - 1; i >= 0; i--) {
      const f = fit(ls[i])
      if (f) return f
    }
    return null
  }
  const shape = shapeOf(w, h)
  return richest(layouts.filter((l) => shapeOf(l.w0, l.h0) === shape)) ?? richest(layouts)
}
