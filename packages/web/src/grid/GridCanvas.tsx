'use client'
import { useControlled, useLabels, useStepBack } from '@unspoken/vessel-ui-core/react'
import { type HTMLAttributes, type ReactNode, type Ref, useId, useRef, useState } from 'react'
import {
  type Box,
  type CollisionRules,
  contentPages,
  dropNew,
  EDGES,
  type Edge,
  gapFor,
  previewMove,
  resizeStep,
  rotateStep,
  type LabelsOf,
} from '@unspoken/vessel-ui-core'
import { clamp } from '@unspoken/vessel-ui-core/internal'
import { DropGhost } from '../chrome'
import { DragLayer } from './DragLayer'
import { GridLayer } from './GridLayer'
import { boxVars, GridTile, type ResizeEdge, TileContent } from './GridTile'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import './grid.css'
import type { GridItem, TileRenderState } from './types'
import { PlacedGhost } from './PlacedGhost'
import { useGridDrag } from './useGridDrag'
import { useGridKeyboard } from './useGridKeyboard'

/** The canvas is as large as its cells: `cell`, `cols` and `rows` size it, not `width` and `height`. */
type CanvasStyle = Omit<StyleProps, 'width' | 'height' | 'minWidth' | 'maxWidth' | 'minHeight' | 'maxHeight'>
type CanvasNative = NativeProps<HTMLAttributes<HTMLDivElement>, 'children' | 'onChange' | 'onSelect' | 'onContextMenu'>

export interface GridCanvasProps<T extends GridItem> extends CanvasStyle, CanvasNative {
  items: T[]
  /** The whole layout after a move / resize, already collision-resolved under `rules` (core `previewMove`). */
  onChange: (next: T[]) => void
  /** What a drop does to the tiles in its way — swap, push, compact, locked tiles, rules of your own (core
   * `CollisionRules`). A refused move or resize shows the red ghost and changes nothing. Default: every built-in
   * rule on. */
  rules?: CollisionRules<T>
  /** Cell size in px. */
  cell: number
  cols: number
  rows: number
  gap?: number
  /** The page shown (items with floor(y / rows) === page), controlled. Leave out and the grid keeps it itself. */
  page?: number
  defaultPage?: number
  /** A drag held past the flip zone's edge, or a key, turned to the next / previous page. */
  onPageChange?: (page: number) => void
  /** Highest page a drag may flip to, from 0. Default: one empty page after the last with a tile (core
   * `contentPages`). */
  maxPage?: number
  /** Pages flip vertically (dwell past the top/bottom), not left/right. */
  vertical?: boolean
  /** Footprints a tile may take — resize arrows only offer these. */
  allowedSizes: (item: T) => [number, number][]
  /** Tiles that may turn a quarter (w ↔ h) from a ↻ badge (core `rotateStep`). Omit = none rotate. */
  canRotate?: (item: T) => boolean
  /** Tiles whose content keeps its clicks (a blocked tile's fixes); a field in one is not dragged by. Default: none. */
  liveTile?: (item: T) => boolean
  /** Omit to hide the ✕. */
  onRemove?: (key: string) => void
  onDragActiveChange?: (active: boolean, key?: string) => void
  /** An item being dragged in from outside (HTML5 drag) — drives the landing ghost, red where `rules` refuse the drop
   * (core `dropNew`). Rules of your own judge a whole item only: with just a size they are left out. */
  pendingItem?: { w: number; h: number } | Omit<T, 'x' | 'y'> | null
  /** It was dropped at page-local cell (x, y) — under a red ghost too, so the app may put it somewhere free. */
  onDropExternal?: (x: number, y: number) => void
  selectedKey?: string | null
  onSelect?: (key: string | null) => void
  /** Ctrl+click (⌘+click on a Mac) "taps" a tile instead of selecting it — the desktop tap. */
  onActivate?: (item: T) => void
  /** Right-click: the tile under the cursor (null on an empty spot) and the page-local cell, plus the screen point
   * for a menu. The browser's own menu is suppressed only when this is set. */
  onContextMenu?: (item: T | null, cell: { x: number; y: number }, at: { clientX: number; clientY: number }) => void
  /** Draws a tile's content. A tile is drawn again when its item, its state or its size changes, and all of them when
   * this function does: keep it stable (`useCallback`) if the grid's parent renders often. */
  renderTile: (item: T, state: TileRenderState) => ReactNode
  /** The element a drag must leave to flip pages (e.g. a phone-frame preview around the grid). Defaults to the
   * canvas itself. */
  flipZone?: () => Element | null
  /** Draw the cell guides (default true). */
  guides?: boolean
  /** Accessible name of the grid. Default: `labels.name`. */
  'aria-label'?: string
  /** Its texts: of the tile chrome (✕, padlock, ↻, resize arrows), of the ghosts, and what the keyboard control
   * speaks. */
  labels?: LabelsOf<'grid'>
  ref?: Ref<HTMLDivElement>
}

/**
 * The paged, drag-and-drop tile grid for React DOM (mouse, touch and pen — pointer events). Press-and-hold or drag a
 * tile to move it — it lifts into the browser's top layer (never clipped, survives a page flip) over a ghost that
 * turns red where it won't land; select a tile to resize it one cell at a time from its edge pads. Every decision
 * (snap, collisions, paging, resize steps) is @unspoken/vessel-ui-core, so it lands exactly like the React Native `GridView`.
 * The canvas may be CSS-scaled: cursor deltas are divided by the on-screen scale.
 */
export function GridCanvas<T extends GridItem>({
  items,
  onChange,
  cell,
  cols,
  rows,
  gap = gapFor(cell),
  page: pageProp,
  defaultPage = 0,
  onPageChange,
  maxPage = contentPages(items, rows),
  vertical = false,
  allowedSizes,
  canRotate,
  liveTile,
  onRemove,
  onDragActiveChange,
  pendingItem,
  onDropExternal,
  selectedKey = null,
  onSelect,
  onActivate,
  onContextMenu,
  renderTile,
  flipZone,
  guides = true,
  'aria-label': ariaLabel,
  labels: own,
  rules,
  ref,
  ...props
}: GridCanvasProps<T>) {
  const labels = useLabels('grid', own)
  const [page, setPage] = useControlled(pageProp, defaultPage, onPageChange)
  const step = cell + gap
  const span = (n: number) => n * step - gap
  const width = span(cols)

  const areaRef = useRef<HTMLDivElement>(null)
  const rootRef = useMergedRef(areaRef, ref)
  const { className, style, rest } = rootProps('vsl-grid-canvas', props, boxVars(0, 0, width, span(rows)))
  const [dropCell, setDropCell] = useState<{ x: number; y: number } | null>(null)
  // Hovered resize arrow → green ghost at the resulting size.
  const [resizePreview, setResizePreview] = useState<Box | null>(null)
  // The hovered tile, tracked here from every pointer move (the tile under the pointer, or none) instead of each
  // tile's own enter / leave: those can be skipped — a tile resized under a still pointer, a drag — and leave a
  // tile stuck "hovered".
  const [hoverKey, setHoverKey] = useState<string | null>(null)

  const instructionsId = useId()
  const kb = useGridKeyboard({
    area: areaRef,
    items,
    cols,
    rows,
    page,
    maxPage,
    selectedKey,
    allowedSizes,
    canRotate,
    onChange,
    onPageChange: setPage,
    onSelect,
    onRemove,
    onResize: (w, box) => commitResize(w, box),
    rules,
    labels,
  })
  const drag = useGridDrag({
    area: areaRef,
    items,
    cols,
    rows,
    page,
    maxPage,
    step,
    width,
    vertical,
    flipZone,
    onChange,
    onPageChange: setPage,
    onSelect,
    onActivate,
    onDragActiveChange,
    onPress: kb.letGo,
    noRoomLabel: labels.noRoom,
    rules,
  })
  const { dragKey, dragged, screenScale } = drag
  // `dragged`, not the key: a tile taken away under the pointer is held no more.
  useStepBack(items, rows, page, setPage, pageProp !== undefined || !!dragged || !!kb.held)

  const pageBase = page * rows
  const pageItems = (kb.held?.layout ?? drag.preview ?? items).filter(
    (w) => Math.floor(w.y / rows) === page && w.key !== dragKey,
  )

  // A resize or turn to `box` as the rules leave it: the new layout, or null when a rule refuses it.
  const resized = (w: T, box: Box) => {
    const p = previewMove(items, w.key, box, cols, rows, rules)
    return p.valid ? p.layout : null
  }
  const ruled = (w: T, box: Box | null) => (box && resized(w, box) ? box : null)
  // ── Arrow resize: core `resizeStep` gives each edge's valid one-cell grow/shrink (and the rules must allow it) ──
  const resizeEdges = (w: T): ResizeEdge[] => {
    const allowed = allowedSizes(w)
    const others = items.filter((o) => o.key !== w.key)
    const one = (edge: Edge, dir: 1 | -1) => ruled(w, resizeStep(w, edge, dir, allowed, others, cols, rows))
    return EDGES.map((edge) => ({ edge, grow: one(edge, 1), shrink: one(edge, -1) }))
  }
  // A rotatable tile's quarter turn (null = no room); undefined for a tile that doesn't rotate.
  const rotateOf = (w: T): Box | null | undefined =>
    canRotate?.(w)
      ? ruled(
          w,
          rotateStep(
            w,
            allowedSizes(w),
            items.filter((o) => o.key !== w.key),
            cols,
            rows,
          ),
        )
      : undefined
  const commitResize = (w: T, box: Box) => {
    setResizePreview(null)
    const next = resized(w, box)
    if (next) onChange(next)
    return next !== null
  }

  // Page-local cell under the cursor for an external drag-in, the footprint centred on the cursor.
  const cellFromClient = (clientX: number, clientY: number, w: number, h: number) => {
    const r = areaRef.current?.getBoundingClientRect()
    if (!r) return { x: 0, y: 0 }
    const s = r.width / width
    const lx = (clientX - r.left) / s - span(w) / 2
    const ly = (clientY - r.top) / s - span(h) / 2
    return { x: clamp(Math.round(lx / step), 0, cols - w), y: clamp(Math.round(ly / step), 0, rows - h) }
  }

  const ds = drag.dropState
  // Would the item from outside land on the hovered cell? The same check the app's `dropNew` makes.
  const dropOk = () => {
    if (!dropCell || !pendingItem) return true
    const whole = 'key' in pendingItem
    const item = { key: '', ...pendingItem, x: dropCell.x, y: dropCell.y + pageBase } as unknown as T
    return dropNew(item, items, cols, rows, whole ? rules : { ...rules, custom: [] }) !== null
  }
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> is for form controls; this is a group of tiles
    <div
      role="group"
      aria-label={ariaLabel ?? labels.name}
      {...rest}
      ref={rootRef}
      className={className}
      style={style}
      onPointerLeave={(e) => {
        rest.onPointerLeave?.(e)
        setDropCell(null)
        setHoverKey(null)
      }}
      onPointerMove={(e) => {
        rest.onPointerMove?.(e)
        const key = (e.target as HTMLElement).closest?.('[data-key]')?.getAttribute('data-key') ?? null
        setHoverKey((k) => (k === key ? k : key))
      }}
      onPointerDown={(e) => {
        rest.onPointerDown?.(e)
        const el = e.target as HTMLElement
        if (
          el === e.currentTarget ||
          el.classList.contains('vsl-grid-canvas__guides') ||
          el.classList.contains('vsl-grid-canvas__guide')
        )
          onSelect?.(null)
      }}
      onContextMenu={(e) => {
        if (dragKey) e.preventDefault() // a finger's long press lifted the tile
        if (!onContextMenu || dragKey) return
        e.preventDefault()
        const key = (e.target as HTMLElement).closest?.('[data-key]')?.getAttribute('data-key')
        const r = areaRef.current?.getBoundingClientRect()
        const s = screenScale()
        const at = (v: number, n: number) => clamp(Math.floor(v / s / step), 0, n - 1)
        onContextMenu(
          (key && items.find((w) => w.key === key)) || null,
          { x: at(e.clientX - (r?.left ?? 0), cols), y: at(e.clientY - (r?.top ?? 0), rows) },
          { clientX: e.clientX, clientY: e.clientY },
        )
      }}
      onDragOver={(e) => {
        rest.onDragOver?.(e)
        if (!pendingItem) return
        e.preventDefault()
        const c = cellFromClient(e.clientX, e.clientY, pendingItem.w, pendingItem.h)
        // dragover fires every few ms — re-render only when the cell changes.
        setDropCell((p) => (p && p.x === c.x && p.y === c.y ? p : c))
      }}
      onDragLeave={(e) => {
        rest.onDragLeave?.(e)
        // Moving onto a child (a tile, the ghost) fires dragleave on the canvas too — only a real exit clears,
        // else the ghost blinks off and on (and the cursor flips to "no drop") on every crossing.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropCell(null)
      }}
      onDrop={(e) => {
        rest.onDrop?.(e)
        if (!pendingItem) return
        e.preventDefault()
        const c = cellFromClient(e.clientX, e.clientY, pendingItem.w, pendingItem.h)
        setDropCell(null)
        onDropExternal?.(c.x, c.y)
      }}
    >
      {guides ? <GridLayer cols={cols} rows={rows} cell={cell} gap={gap} /> : null}
      <span id={instructionsId} className="vsl-visually-hidden">
        {kb.instructions}
      </span>
      <span className="vsl-visually-hidden" aria-live="polite">
        {kb.message}
      </span>

      {dropCell && pendingItem ? (
        <PlacedGhost
          box={{ ...dropCell, w: pendingItem.w, h: pendingItem.h }}
          step={step}
          span={span}
          inert
          refused={dropOk() ? undefined : labels.noRoom}
        />
      ) : null}
      {/* Behind the tiles: the tile keeps covering its own cells and only the grown-into area shows green. */}
      {resizePreview ? (
        <PlacedGhost box={{ ...resizePreview, y: resizePreview.y - pageBase }} step={step} span={span} />
      ) : null}

      {pageItems.map((w) => {
        const active = !dragged && (hoverKey === w.key || kb.focusKey === w.key || selectedKey === w.key)
        return (
          <GridTile
            key={w.key}
            item={w}
            selected={selectedKey === w.key}
            hover={hoverKey === w.key && !dragged}
            active={active}
            focused={kb.focusKey === w.key}
            held={kb.held?.key === w.key}
            heldValid={kb.held?.valid}
            focusProps={kb.tileProps(w, instructionsId, drag.busy)}
            step={step}
            pageBase={pageBase}
            span={span}
            renderTile={renderTile}
            onPointerDown={drag.onPointerDown}
            onRemove={onRemove}
            resizeEdges={active ? resizeEdges(w) : NO_EDGES}
            rotate={active ? rotateOf(w) : undefined}
            live={liveTile?.(w)}
            onResizeHover={setResizePreview}
            onResizeCommit={(box) => commitResize(w, box)}
            labels={own}
          />
        )
      })}

      {dragged ? (
        <>
          <div
            ref={drag.ghostRef}
            className="vsl-grid-canvas__ghost"
            style={{ ...boxVars(0, 0, span(dragged.w), span(dragged.h)), transform: drag.ghostTransform() }}
          >
            <DropGhost ok={ds?.valid ?? true} width={span(dragged.w)} height={span(dragged.h)} label={ds?.label} />
          </div>
          <DragLayer ref={drag.dragElRef} style={boxVars(0, 0, span(dragged.w), span(dragged.h))}>
            <div className="vsl-grid-drag__tile" data-invalid={ds && !ds.valid ? '' : undefined}>
              <TileContent
                item={dragged}
                renderTile={renderTile}
                hover={false}
                selected={false}
                width={span(dragged.w)}
                height={span(dragged.h)}
              />
            </div>
          </DragLayer>
        </>
      ) : null}
    </div>
  )
}
// Only a tile that shows its pads needs them worked out: each edge asks the rules twice.
const NO_EDGES: ResizeEdge[] = []
