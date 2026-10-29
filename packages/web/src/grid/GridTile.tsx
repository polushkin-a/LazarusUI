import { Fragment, type ReactNode, useState } from 'react'
import { arrowPos, type Box, type Edge, padPos } from '@lazarus-ui/core'
import { HoverRing, RemoveBadge, ResizeArrow, ResizePad, SelectedRing } from '../chrome'
import { PointerNone, TileWrapper } from './GridCanvas.styles'
import type { GridItem, TileRenderState } from './types'

// Mouse pads draw 30% smaller than the phone's finger-sized ones.
const PAD_SCALE = 0.7

/** Per-edge one-cell resize availability (core `resizeStep`). */
export interface ResizeEdge {
  edge: Edge
  grow: Box | null
  shrink: Box | null
}

interface GridTileProps<T extends GridItem> {
  item: T
  selected: boolean
  step: number
  pageBase: number
  span: (n: number) => number
  renderTile: (item: T, state: TileRenderState) => ReactNode
  onPointerDown: (e: React.MouseEvent, item: T) => void
  onRemove?: (key: string) => void
  resizeEdges: ResizeEdge[]
  onResizeHover: (box: Box | null) => void
  onResizeCommit: (box: Box) => void
}

// The DOM grid is always editable (canon "PC - Home"): hover is the editing affordance — the ✕ plus a pad on
// every edge (hovering a live pad swaps it for its arrows, clicking an arrow steps one cell) and a 2px
// --outline ring — and tells the tile it's hovered, so it can lift its surface. A selected tile (its settings
// are open) gets the 3px --primary ring instead; its size shows in the settings header, not on the tile.
export function GridTile<T extends GridItem>({
  item,
  selected,
  step,
  pageBase,
  span,
  renderTile,
  onPointerDown,
  onRemove,
  resizeEdges,
  onResizeHover,
  onResizeCommit,
}: GridTileProps<T>) {
  const [hover, setHover] = useState(false)
  const [hoverEdge, setHoverEdge] = useState<Edge | null>(null)
  const W = span(item.w)
  const H = span(item.h)
  const stop = (e: React.MouseEvent) => e.stopPropagation()

  const arrow = (edge: Edge, grow: boolean, box: Box) => (
    <div
      key={`${edge}${grow}`}
      style={{
        position: 'absolute',
        ...arrowPos(edge, grow, W, H),
        zIndex: 6,
        cursor: 'pointer',
        animation: 'lzArrowIn .3s var(--sp-fast, ease) both',
      }}
      title={grow ? 'Grow one cell' : 'Shrink one cell'}
      onMouseEnter={() => onResizeHover(box)}
      onMouseLeave={() => onResizeHover(null)}
      onMouseDown={stop}
      onClick={(e) => {
        e.stopPropagation()
        onResizeHover(null)
        onResizeCommit(box)
      }}
    >
      <ResizeArrow edge={edge} grow={grow} />
    </div>
  )

  return (
    <TileWrapper
      className={`lz-ctile${selected ? ' lz-selected' : ''}`}
      data-key={item.key}
      onMouseDown={(e) => onPointerDown(e, item)}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => {
        setHover(false)
        setHoverEdge(null)
        onResizeHover(null)
      }}
      $x={item.x * step}
      $y={(item.y - pageBase) * step}
      $w={W}
      $h={H}
      $selected={selected}
    >
      <PointerNone>{renderTile(item, { hover, selected, width: W, height: H })}</PointerNone>
      {selected ? <SelectedRing /> : hover ? <HoverRing /> : null}
      {hover && onRemove ? <RemoveBadge onPress={() => onRemove(item.key)} /> : null}

      {hover
        ? resizeEdges.map(({ edge, grow, shrink }) => {
            const live = !!(grow || shrink)
            if (hoverEdge === edge && live) {
              return (
                <Fragment key={edge}>
                  {grow && arrow(edge, true, grow)}
                  {shrink && arrow(edge, false, shrink)}
                </Fragment>
              )
            }
            return (
              <div
                key={edge}
                className="lz-chandle"
                style={{ position: 'absolute', ...padPos(edge, W, H, PAD_SCALE), zIndex: 5 }}
                onMouseDown={stop}
                onMouseEnter={() => live && setHoverEdge(edge)}
              >
                <ResizePad edge={edge} live={live} scale={PAD_SCALE} />
              </div>
            )
          })
        : null}
    </TileWrapper>
  )
}
