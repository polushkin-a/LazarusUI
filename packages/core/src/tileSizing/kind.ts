import type { Shape } from '../tileFit'
import type { TileNode } from './nodes'

/** What a layout builder gets besides the box: the tile radius in design units, the scale and the cell. */
export interface Ctx {
  R: number
  s: number
  cell: number
}
/** One layout, drawn 1:1 for W0×H0. `b` builds it for the stretched design box W×H (≥ W0×H0 on one axis). */
export interface Layout<D> {
  id: string
  shape: Shape
  W0: number
  H0: number
  b: (W: number, H: number, d: D, c: Ctx) => TileNode[]
}
/** A tile kind: its name, sample data (review, tests) and layouts, simplest → richest per shape. */
export interface Kind<D> {
  name: string
  d: D
  layouts: Layout<D>[]
}
export const L = <D>(id: string, shape: Shape, W0: number, H0: number, b: Layout<D>['b']): Layout<D> => ({
  id,
  shape,
  W0,
  H0,
  b,
})
/** One builder for several shapes: 'square:114:114' entries. */
export const each = <D>(id: string, boxes: string[], b: Layout<D>['b']): Layout<D>[] =>
  boxes.map((z) => {
    const [sh, w0, h0] = z.split(':')
    return L(id, sh as Shape, +w0, +h0, b)
  })
