import type { Shape } from '../tileFit'
import type { TileNode } from './nodes'

/** What a layout builder gets besides the box: the tile radius in design units, the scale, the cell, and whether the
 * level meters are on (Wave Link). */
export interface Ctx {
  R: number
  s: number
  cell: number
  met: boolean
  /** «Icons outside» (tile setting): sliders show their icon as a button beside the fader when it fits. */
  iconsOut: boolean
}
/** One layout, drawn 1:1 for W0×H0. `b` builds it for the stretched design box W×H (≥ W0×H0 on one axis). */
export interface Layout<D> {
  id: string
  shape: Shape
  W0: number
  H0: number
  b: (W: number, H: number, d: D, c: Ctx) => TileNode[]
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
}
export const L = <D>(
  id: string,
  shape: Shape,
  W0: number,
  H0: number,
  b: Layout<D>['b'],
  o: { cap?: number } = {},
): Layout<D> => ({ id, shape, W0, H0, b, ...o })
/** One builder for several shapes: 'square:114:114' entries. */
export const each = <D>(id: string, boxes: string[], b: Layout<D>['b']): Layout<D>[] =>
  boxes.map((z) => {
    const [sh, w0, h0] = z.split(':')
    return L(id, sh as Shape, +w0, +h0, b)
  })
