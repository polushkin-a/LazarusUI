'use client'
import { type Box, sizeLabel } from '@unspoken/vessel-ui-core'
import { DropGhost } from '../chrome'
import { boxVars } from './GridTile'

/** A landing ghost at a page-local box: an external drag-in's cell, or a hovered resize arrow's result. */
export function PlacedGhost({
  box,
  step,
  span,
  inert,
  refused,
}: {
  box: Box
  step: number
  span: (n: number) => number
  inert?: boolean
  /** Why it won't land: the ghost is red with this text. */
  refused?: string
}) {
  const w = span(box.w)
  const h = span(box.h)
  return (
    <div
      className="vsl-grid-canvas__placed"
      data-inert={inert ? '' : undefined}
      style={boxVars(box.x * step, box.y * step, w, h)}
    >
      <DropGhost ok={!refused} width={w} height={h} label={refused ?? sizeLabel(box.w, box.h)} />
    </div>
  )
}
