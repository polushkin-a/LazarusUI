'use client'
import { type HTMLAttributes, memo, type ReactNode, useEffect, useRef, useState } from 'react'
import { arrowPairPos, type Box, type Edge, type LabelsOf, padPos } from '@unspoken/vessel-ui-core'
import { sameFields } from '@unspoken/vessel-ui-core/internal'
import {
  FocusRing,
  HoverRing,
  LockBadge,
  RemoveBadge,
  ResizeArrowPair,
  ResizePad,
  RotateBadge,
  SelectedRing,
} from '../chrome'
import { useIsoLayoutEffect } from '../a11y'
import type { CSSVars } from '../system'
import type { GridItem, TileRenderState } from './types'

/** A box in px as the --_x / --_y / --_w / --_h custom properties grid.css reads. */
export const boxVars = (x: number, y: number, w?: number, h?: number): CSSVars => ({
  '--_x': `${x}px`,
  '--_y': `${y}px`,
  '--_w': w == null ? undefined : `${w}px`,
  '--_h': h == null ? undefined : `${h}px`,
})

interface TileContentProps<T extends GridItem> extends TileRenderState {
  item: T
  renderTile: (item: T, state: TileRenderState) => ReactNode
}

/** What the app draws in a tile. The grid renders on every hover, drag step and parent render; a tile is drawn again only
 * when its own item, state or size changes, or the app gives another `renderTile`. */
export const TileContent = memo(
  function TileContent<T extends GridItem>({ item, renderTile, ...state }: TileContentProps<T>) {
    return renderTile(item, state)
  },
  ({ item: a, ...prev }, { item: b, ...next }) => sameFields(a, b) && sameFields(prev, next),
) as <T extends GridItem>(props: TileContentProps<T>) => ReactNode

// Mouse pads draw 30% smaller than the phone's finger-sized ones.
const PAD_SCALE = 0.7

/** Per-edge one-cell resize availability (core `resizeStep`). */
export interface ResizeEdge {
  edge: Edge
  grow: Box | null
  shrink: Box | null
}

const CONTROLS =
  'a[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [tabindex], [contenteditable]:not([contenteditable="false"])'
/** The content of a tile that is no live one: the pointer passes it by, and so do Tab and Enter. Only its controls are
 * inert, not all of it: what it says is there for a screen reader to read. */
function StillContent({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useIsoLayoutEffect(() => {
    const el = ref.current as HTMLDivElement
    const still = () => {
      for (const control of el.querySelectorAll(CONTROLS)) control.setAttribute('inert', '')
    }
    still()
    const watch = new MutationObserver(still)
    watch.observe(el, { childList: true, subtree: true, attributeFilter: ['tabindex', 'href', 'contenteditable'] })
    return () => watch.disconnect()
  }, [])
  return (
    <div ref={ref} className="vsl-grid-canvas__content">
      {children}
    </div>
  )
}

interface GridTileProps<T extends GridItem> {
  item: T
  selected: boolean
  /** The pointer is over this tile (tracked by the canvas — see GridCanvas `hoverKey`). */
  hover: boolean
  /** Show the edit affordances (✕, ↻, resize pads): hovered, keyboard-focused or selected — so a keyboard and a
   * touch screen (tap to select) reach them too, not only a mouse. */
  active: boolean
  /** Keyboard focus is on the tile itself. */
  focused?: boolean
  /** Held from the keyboard (picked up with Space); `false` when where it is now has no room. */
  held?: boolean
  heldValid?: boolean
  /** The keyboard props of the tile's focusable wrapper (`useGridKeyboard`). */
  focusProps?: HTMLAttributes<HTMLDivElement>
  step: number
  pageBase: number
  span: (n: number) => number
  renderTile: (item: T, state: TileRenderState) => ReactNode
  onPointerDown: (e: React.PointerEvent, item: T) => void
  onRemove?: (key: string) => void
  resizeEdges: ResizeEdge[]
  /** A rotatable tile: its quarter-turned box (core `rotateStep`), or null when there's no room. Undefined = the
   * tile doesn't rotate (no ↻ badge). */
  rotate?: Box | null
  /** Its content keeps its clicks (a blocked tile's fixes); every other tile's content is inert. */
  live?: boolean
  onResizeHover: (box: Box | null) => void
  onResizeCommit: (box: Box) => void
  /** The chrome's texts. */
  labels?: LabelsOf<'grid'>
}

// The DOM grid is always editable: hover (or keyboard focus, or selection — a touch screen's
// tap) shows the editing affordances — the ✕ plus a pad on every edge (touching a live pad turns it into its arrow
// pill, pressing a half steps one cell) and a 2px --vsl-outline ring — and tells the tile it's hovered, so it can lift
// its surface. A selected tile (its settings
// are open) gets the 3px --vsl-primary ring instead; its size shows in the settings header, not on the tile.
// Hover itself comes from the canvas (one pointer, one hovered tile), not from this tile's enter / leave events,
// which a resize under a still pointer or a drag could skip — leaving a tile stuck "hovered".
export function GridTile<T extends GridItem>({
  item,
  selected,
  hover,
  active,
  focused,
  held,
  heldValid,
  focusProps,
  step,
  pageBase,
  span,
  renderTile,
  onPointerDown,
  onRemove,
  resizeEdges,
  rotate,
  live,
  onResizeHover,
  onResizeCommit,
  labels,
}: GridTileProps<T>) {
  const [hoverEdge, setHoverEdge] = useState<Edge | null>(null)
  const W = span(item.w)
  const H = span(item.h)
  const stop = (e: React.PointerEvent) => e.stopPropagation()
  const content = (
    <TileContent item={item} renderTile={renderTile} hover={hover} selected={selected} width={W} height={H} />
  )
  const edits = active && !held && !item.locked
  // The landing ghost on the grid, when it is this tile's: another tile's is not for this one to clear.
  const ghost = useRef(false)
  const showGhost = (box: Box | null) => {
    ghost.current = !!box
    onResizeHover(box)
  }
  // Losing the affordances, or the tile itself, closes the open arrow pill and its landing ghost.
  useEffect(() => {
    if (!edits) return
    return () => {
      setHoverEdge(null)
      if (ghost.current) onResizeHover(null)
      ghost.current = false
    }
  }, [edits, onResizeHover])

  return (
    <div
      className="vsl-grid-canvas__tile"
      data-selected={selected || undefined}
      data-key={item.key}
      data-held={held || undefined}
      data-invalid={held && !heldValid ? '' : undefined}
      {...focusProps}
      onPointerDown={(e) => onPointerDown(e, item)}
      style={boxVars(item.x * step, (item.y - pageBase) * step, W, H)}
    >
      {live ? content : <StillContent>{content}</StillContent>}
      {focused || held ? <FocusRing /> : selected ? <SelectedRing /> : hover ? <HoverRing /> : null}
      {active && item.locked ? <LockBadge title={labels?.locked} /> : null}
      {edits && onRemove ? <RemoveBadge title={labels?.remove} onPress={() => onRemove(item.key)} /> : null}
      {edits && rotate !== undefined ? (
        <RotateBadge
          disabled={!rotate}
          labels={labels}
          onHover={(on) => showGhost(on ? rotate : null)}
          onPress={() => {
            showGhost(null)
            if (rotate) onResizeCommit(rotate)
          }}
        />
      ) : null}

      {edits
        ? resizeEdges.map(({ edge, grow, shrink }) => {
            const live = !!(grow || shrink)
            if (hoverEdge === edge && live) {
              const pos = arrowPairPos(edge, W, H)
              return (
                <div key={edge} className="vsl-grid-canvas__arrows" style={boxVars(pos.left, pos.top)}>
                  <ResizeArrowPair
                    edge={edge}
                    vertical={pos.vertical}
                    outsideFirst={pos.outsideFirst}
                    canGrow={!!grow}
                    canShrink={!!shrink}
                    labels={labels}
                    onHover={(g) => showGhost(g === null ? null : g ? grow : shrink)}
                    onPick={(g) => {
                      const box = g ? grow : shrink
                      showGhost(null)
                      if (box) onResizeCommit(box)
                    }}
                  />
                </div>
              )
            }
            return (
              // biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: the keyboard resizes by Shift + arrows
              <div
                key={edge}
                className="vsl-grid-canvas__pad"
                style={(({ left, top }) => boxVars(left, top))(padPos(edge, W, H, PAD_SCALE))}
                onPointerDown={stop}
                // The mouse opens it on its way; a finger by a press of its own, or the arrow that came under it would
                // take the same press.
                onPointerOver={(e) =>
                  e.pointerType !== 'touch' && e.pointerType !== 'pen' && live && setHoverEdge(edge)
                }
                onClick={() => live && setHoverEdge(edge)}
              >
                <ResizePad edge={edge} live={live} scale={PAD_SCALE} />
              </div>
            )
          })
        : null}
    </div>
  )
}
