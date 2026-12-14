import type { Shape } from '../tileFit'
import type { TileText } from '../text'
import type { Paint, TileNode } from './nodes'

/** What a layout builder gets besides the box: the tile radius in design units, the scale, the cell, and whether the
 * level meters are on (Wave Link). */
export interface Ctx {
  R: number
  s: number
  cell: number
  met: boolean
  /** «Icons outside» (tile setting): sliders show their icon as a button beside the fader when it fits. */
  iconsOut: boolean
  /** The footprint, cells (read back from the box), and the look the kind's `route` picked for it. */
  fw: number
  fh: number
  rt: string | null
  /** The tile's words (`TILE_TEXT`, or the app's). */
  tx: TileText
}
/** What the tile itself wears for some data: a tint (an alert fill), the alert ring, a whole-tile tap, a radius. */
export interface Shell {
  tint?: Paint
  alert?: boolean
  /** The whole tile is one button: the tap id it reports (and what a screen reader calls it). */
  tap?: string
  lbl?: string
  /** Its corner radius, px (default: the cell's). */
  rad?: number
  /** The radius eases when it changes (a play button turning round). */
  morph?: boolean
}
/** A builder: the box (design units, or real px for `real` / `old`), the data, the context → absolute nodes. */
export type Builder<D> = (W: number, H: number, d: D, c: Ctx) => TileNode[]
/** One layout, drawn 1:1 for W0×H0. `b` builds it for the stretched design box W×H (≥ W0×H0 on one axis). */
export interface Layout<D> {
  id: string
  shape: Shape
  W0: number
  H0: number
  /** None for a kind that draws in real px (`Kind.real`): the box then only says whether the size has room. */
  b?: Builder<D>
  /** Builds at s ≤ max(cap, 1): the free length goes to the content, never to bigger type (strips). */
  cap?: number
}
/** A tile kind: its name, sample data (review, tests) and layouts, simplest → richest per shape. */
export interface Kind<D> {
  name: string
  d: D
  layouts: Layout<D>[]
  /** 'stretch': builds at s = min(fit, max(1, cell / 74)) — items grow with the cell, more of them fit (collections). */
  grow?: 'stretch'
  /** Its layouts measure text at real size too (`EF` doesn't grow with s), as `T` draws it. */
  realText?: boolean
  /**
   * Canon rounds 13–16: the kind draws in real px (the designer's `RB` builders) — the layouts above only decide
   * whether the box has room (s ≥ 0.8). `route` 'r12' still draws the layout.
   */
  real?: Builder<D>
  /** The look a footprint takes: 'r12' the layout, 'old' `old`, anything else reaches `real` as `c.rt`. */
  route?: (fw: number, fh: number, d: D, o: { iconsOut: boolean }) => string | null
  /** The previous tile for the footprints `route` sends here ('old'), real px. */
  old?: Builder<D>
  /** The tile's own look for the data (see `Shell`). */
  shell?: (d: D, W: number, H: number, tx: TileText) => Shell
  /** Footprints the owner rejected: drawn blocked at any cell. */
  reject?: (fw: number, fh: number, d: D) => boolean
}
export const L = <D>(
  id: string,
  shape: Shape,
  W0: number,
  H0: number,
  b?: Builder<D>,
  o: { cap?: number } = {},
): Layout<D> => ({ id, shape, W0, H0, ...(b ? { b } : {}), ...o })
/** One builder for several shapes: 'square:114:114' entries. */
export const each = <D>(id: string, boxes: string[], b?: Builder<D>): Layout<D>[] =>
  boxes.map((z) => {
    const [sh, w0, h0] = z.split(':')
    return L(id, sh as Shape, +w0, +h0, b)
  })
