'use client'
import { type ReactNode, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import {
  type Box,
  clamp as clampN,
  EDGE_DWELL_MS,
  EDGES,
  type Edge,
  gapFor,
  nextFlipPage,
  previewMove,
  resizeStep,
  resolveAndFit,
  rotateStep,
  sizeLabel,
  snapMove,
} from '@lazarus-ui/core'
import { DropGhost } from '../chrome'
import { GridLayer } from './GridLayer'
import { boxVars, GridTile, type ResizeEdge } from './GridTile'
import './grid.css'
import type { GridItem, TileRenderState } from './types'
import { type GridKeyboardLabels, useGridKeyboard } from './useGridKeyboard'

// After a held-edge flip, wait before the next one so a tile held at the edge advances one page at a time.
const FLIP_COOLDOWN_MS = 500
// Press-and-hold this long (or move 5px) to pick a tile up; a shorter click selects it.
const HOLD_MS = 500

export interface GridCanvasProps<T extends GridItem> {
  items: T[]
  /** The whole layout after a move / resize, already collision-resolved (core `resolveAndFit`). */
  onChange: (next: T[]) => void
  /** Cell size in px. */
  cell: number
  cols: number
  rows: number
  gap?: number
  /** The page shown (items with floor(y / rows) === page). */
  page: number
  /** A drag held past the flip zone's edge asks for the next / previous page. */
  onPageChange: (page: number) => void
  /** Highest page a drag may flip to (usually content pages + 1 fresh page). */
  maxPage: number
  /** Pages flip vertically (dwell past the top/bottom), not left/right. */
  vertical?: boolean
  /** Footprints a tile may take — resize arrows only offer these. */
  allowedSizes: (item: T) => [number, number][]
  /** Tiles that may turn a quarter (w ↔ h) from a ↻ badge (core `rotateStep`). Omit = none rotate. */
  canRotate?: (item: T) => boolean
  /** Tiles whose content keeps its clicks (a blocked tile's fixes). Default: none. */
  liveTile?: (item: T) => boolean
  /** Omit to hide the ✕. */
  onRemove?: (key: string) => void
  onDragActiveChange?: (active: boolean, key?: string) => void
  /** An item being dragged in from outside (HTML5 drag) — drives the landing ghost. */
  pendingItem?: { w: number; h: number } | null
  /** It was dropped at page-local cell (x, y). */
  onDropExternal?: (x: number, y: number) => void
  selectedKey?: string | null
  onSelect?: (key: string | null) => void
  /** Ctrl/⌘+click "taps" a tile instead of selecting it — the desktop tap. */
  onActivate?: (item: T) => void
  /** Right-click: the tile under the cursor (null on an empty spot) and the page-local cell, plus the screen point
   * for a menu. The browser's own menu is suppressed only when this is set. */
  onContextMenu?: (item: T | null, cell: { x: number; y: number }, at: { clientX: number; clientY: number }) => void
  renderTile: (item: T, state: TileRenderState) => ReactNode
  /** The element a drag must leave to flip pages (e.g. a phone-frame preview around the grid). Defaults to the
   * canvas itself. */
  flipZone?: () => Element | null
  /** Draw the cell guides (default true). */
  guides?: boolean
  id?: string
  /** Accessible name of the grid. Default `Tiles`. */
  'aria-label'?: string
  /** Texts the keyboard control speaks and shows (i18n). */
  keyboardLabels?: GridKeyboardLabels
}

/**
 * The paged, drag-and-drop tile grid for React DOM (mouse, touch and pen — pointer events). Press-and-hold or drag a tile to move it — it lifts
 * into a <body> portal (never clipped, survives a page flip) over a ghost that turns red where it won't land;
 * select a tile to resize it one cell at a time from its edge pads. Every decision (snap, collisions, paging,
 * resize steps) is @lazarus-ui/core, so it lands exactly like the React Native `GridView`. The canvas may be
 * CSS-scaled: cursor deltas are divided by the on-screen scale.
 */
export function GridCanvas<T extends GridItem>({
  items,
  onChange,
  cell,
  cols,
  rows,
  gap = gapFor(cell),
  page,
  onPageChange,
  maxPage,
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
  id,
  'aria-label': ariaLabel = 'Tiles',
  keyboardLabels,
}: GridCanvasProps<T>) {
  const step = cell + gap
  const span = (n: number) => n * step - gap
  const width = span(cols)

  const areaRef = useRef<HTMLDivElement>(null)
  const dragElRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLDivElement>(null)

  const [dragKey, setDragKey] = useState<string | null>(null)
  const [dropCell, setDropCell] = useState<{ x: number; y: number } | null>(null)
  // Will the live drop land? Green ghost + size, or red "No room".
  const [dropState, setDropState] = useState<{ valid: boolean; label: string } | null>(null)
  // Live reflow: while a tile hovers a cell, the rest of the layout is drawn as the drop would leave it
  // (core `previewMove` — the same resolveAndFit the drop commits), so neighbours slide aside during the hover.
  const [preview, setPreview] = useState<T[] | null>(null)
  const lastMoveCell = useRef('')
  // Hovered resize arrow → green ghost at the resulting size.
  const [resizePreview, setResizePreview] = useState<Box | null>(null)
  // The hovered tile, tracked here from every pointer move (the tile under the pointer, or none) instead of each
  // tile's own enter / leave: those can be skipped — a tile resized under a still pointer, a drag — and leave a
  // tile stuck "hovered".
  const [hoverKey, setHoverKey] = useState<string | null>(null)

  // Live drag geometry (grid-local px), kept in a ref and painted straight to the DOM — no re-render per move.
  const dragRef = useRef<null | {
    key: string
    px0: number
    py0: number
    px: number
    py: number
    cx: number
    cy: number
  }>(null)
  const edgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const edgeRef = useRef(0)
  // Latest values for the window listeners / timer callbacks.
  const live = useRef({ page, maxPage, items, onChange, onPageChange })
  live.current = { page, maxPage, items, onChange, onPageChange }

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
    onPageChange,
    onSelect,
    onRemove,
    onResize: (w, box) => commitResize(w, box),
    labels: keyboardLabels,
  })

  const pageBase = page * rows
  const pageItems = (kb.held?.layout ?? preview ?? items).filter(
    (w) => Math.floor(w.y / rows) === page && w.key !== dragKey,
  )
  const dragged = dragKey ? items.find((w) => w.key === dragKey) : undefined
  const screenScale = () => {
    const r = areaRef.current?.getBoundingClientRect()
    return r && r.width > 0 ? r.width / width : 1
  }

  // The landing ghost's snapped cell. Also rendered inline: mounted at 0,0 and moved by `paint` it would glide in
  // from the top-left cell (its transform transition starts once paint's getBoundingClientRect forces a style).
  const ghostTransform = () => {
    const d = dragRef.current
    const cur = d && live.current.items.find((w) => w.key === d.key)
    if (!d || !cur) return undefined
    const cx = clampN(Math.round(d.px / step), 0, cols - cur.w)
    const cy = clampN(Math.round(d.py / step), 0, rows - cur.h)
    return `translate(${cx * step}px, ${cy * step}px)`
  }

  const paint = () => {
    const d = dragRef.current
    if (!d) return
    const area = areaRef.current?.getBoundingClientRect()
    const s = screenScale()
    // The lifted tile is portaled to <body> (position: fixed): paint it in SCREEN coords.
    if (dragElRef.current) {
      dragElRef.current.style.transform = `translate(${(area?.left ?? 0) + d.px * s}px, ${(area?.top ?? 0) + d.py * s}px) scale(${s})`
    }
    const g = ghostTransform()
    if (ghostRef.current && g) ghostRef.current.style.transform = g
  }

  // ── Edge-dwell → flip (mirrors the native pager's timing) ──
  const armEdge = (dir: number) => {
    if (edgeTimer.current) {
      clearTimeout(edgeTimer.current)
      edgeTimer.current = null
    }
    if (dir === 0) return
    edgeTimer.current = setTimeout(() => {
      edgeTimer.current = null
      const { page: p, maxPage: mp } = live.current
      const next = nextFlipPage(p, dir, mp)
      if (next === p) return
      live.current.onPageChange(next)
      edgeTimer.current = setTimeout(() => {
        edgeTimer.current = null
        if (edgeRef.current === dir) armEdge(dir)
      }, FLIP_COOLDOWN_MS)
    }, EDGE_DWELL_MS)
  }
  const setEdge = (dir: number) => {
    if (dir === edgeRef.current) return
    edgeRef.current = dir
    armEdge(dir)
  }

  // The drop as it stands: snap the live position, then core `previewMove` (the same resolveAndFit the drop
  // commits). Drives both the ghost (green / red "No room") and the live reflow of the other tiles.
  const dropFor = (d: NonNullable<typeof dragRef.current>) => {
    const { items: all, page: p } = live.current
    const cur = all.find((w) => w.key === d.key)
    if (!cur) return null
    const box = snapMove(cur, d.px, d.py, step, p * rows, cols, rows)
    return { cur, box, ...previewMove(all, d.key, box, cols, rows) }
  }
  // Re-preview when the hovered cell (or the page under it) changes — not on every pixel.
  const refreshPreview = (force = false) => {
    const d = dragRef.current
    if (!d) return
    const drop = dropFor(d)
    if (!drop) return
    const cell = `${live.current.page}:${drop.box.x}:${drop.box.y}`
    if (!force && cell === lastMoveCell.current) return
    lastMoveCell.current = cell
    const moved = drop.box.x !== drop.cur.x || drop.box.y !== drop.cur.y
    setPreview(moved ? drop.layout : null)
    setDropState({ valid: drop.valid, label: drop.valid ? sizeLabel(drop.cur.w, drop.cur.h) : 'No room' })
  }

  // ── Pick up: hold or move 5px; a plain click selects; Ctrl/⌘-click activates ──
  const onPointerDown = (e: React.PointerEvent, w: T) => {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    if (e.ctrlKey || e.metaKey) {
      onActivate?.(w)
      return
    }
    // A locked tile never lifts: a press only selects it (its settings can unlock it).
    if (w.locked) {
      onSelect?.(w.key)
      return
    }
    const sx = e.clientX
    const sy = e.clientY
    let done = false
    const finish = () => {
      done = true
      clearTimeout(timer)
      window.removeEventListener('pointermove', onWinMove)
      window.removeEventListener('pointerup', onWinUp)
      window.removeEventListener('pointercancel', finish)
    }
    const timer = setTimeout(() => {
      if (done) return
      finish()
      beginMove(sx, sy, w)
    }, HOLD_MS)
    const onWinMove = (me: PointerEvent) => {
      if (Math.abs(me.clientX - sx) > 5 || Math.abs(me.clientY - sy) > 5) {
        finish()
        beginMove(sx, sy, w)
      }
    }
    const onWinUp = () => {
      finish()
      onSelect?.(w.key)
    }
    window.addEventListener('pointermove', onWinMove)
    window.addEventListener('pointerup', onWinUp)
    // The browser took the gesture over (a scroll, a system gesture): neither a select nor a lift.
    window.addEventListener('pointercancel', finish)
  }

  // Window listeners are attached synchronously on pick-up (a fast release must not slip past them) and call
  // through refs, so the re-renders a drag causes (page flips, live data) never re-bind them.
  const handlers = useRef({ move: (_: PointerEvent) => {}, up: (_commit: boolean) => {} })
  const winMove = useRef((e: PointerEvent) => handlers.current.move(e)).current
  const winUp = useRef(() => handlers.current.up(true)).current
  const winCancel = useRef(() => handlers.current.up(false)).current
  const unbind = () => {
    window.removeEventListener('pointermove', winMove)
    window.removeEventListener('pointerup', winUp)
    window.removeEventListener('pointercancel', winCancel)
  }

  const beginMove = (cx: number, cy: number, w: T) => {
    const px = w.x * step
    const py = (w.y - pageBase) * step
    dragRef.current = { key: w.key, px0: px, py0: py, px, py, cx, cy }
    lastMoveCell.current = ''
    setDragKey(w.key)
    onDragActiveChange?.(true, w.key)
    refreshPreview(true)
    window.addEventListener('pointermove', winMove)
    window.addEventListener('pointerup', winUp)
    window.addEventListener('pointercancel', winCancel)
  }

  const onMove = (e: PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const s = screenScale()
    d.px = d.px0 + (e.clientX - d.cx) / s
    d.py = d.py0 + (e.clientY - d.cy) / s
    // Cross-page flip: hold the tile past the flip zone's edge (portrait: left/right, landscape: top/bottom).
    const zone = (flipZone?.() ?? areaRef.current)?.getBoundingClientRect()
    if (zone) {
      const [lo, hi, at] = vertical ? [zone.top, zone.bottom, e.clientY] : [zone.left, zone.right, e.clientX]
      setEdge(at > hi ? 1 : at < lo ? -1 : 0)
    }
    refreshPreview()
    paint()
  }

  // A cancelled gesture puts the tile back; a release commits the previewed drop.
  const onUp = (commit: boolean) => {
    unbind()
    if (edgeTimer.current) clearTimeout(edgeTimer.current)
    edgeTimer.current = null
    const d = dragRef.current
    dragRef.current = null
    edgeRef.current = 0
    setDropState(null)
    setPreview(null)
    setDragKey(null)
    onDragActiveChange?.(false)
    if (!d || !commit) return
    // Commit exactly what the hover previewed.
    const drop = dropFor(d)
    if (!drop || (drop.box.x === drop.cur.x && drop.box.y === drop.cur.y)) return
    live.current.onChange(drop.layout)
  }

  handlers.current = { move: onMove, up: onUp }
  // Unmounting mid-drag: drop the listeners and any pending flip.
  useEffect(
    () => () => {
      unbind()
      if (edgeTimer.current) clearTimeout(edgeTimer.current)
    },
    [],
  )

  // Re-apply the live geometry after any re-render (notably right after a page flip).
  useLayoutEffect(() => {
    if (dragRef.current) paint()
  })
  // A flip mid-drag changes the page under a still cursor: preview the new page's drop.
  useEffect(() => {
    if (dragRef.current) refreshPreview(true)
  }, [page])

  // ── Arrow resize: core `resizeStep` gives each edge's valid one-cell grow/shrink ──
  const resizeEdges = (w: T): ResizeEdge[] => {
    const allowed = allowedSizes(w)
    const others = items.filter((o) => o.key !== w.key)
    const one = (edge: Edge, dir: 1 | -1) => resizeStep(w, edge, dir, allowed, others, cols, rows)
    return EDGES.map((edge) => ({ edge, grow: one(edge, 1), shrink: one(edge, -1) }))
  }
  // A rotatable tile's quarter turn (null = no room); undefined for a tile that doesn't rotate.
  const rotateOf = (w: T): Box | null | undefined =>
    canRotate?.(w)
      ? rotateStep(
          w,
          allowedSizes(w),
          items.filter((o) => o.key !== w.key),
          cols,
          rows,
        )
      : undefined
  const commitResize = (w: T, box: Box) => {
    setResizePreview(null)
    onChange(
      resolveAndFit(
        { ...w, ...box },
        { x: w.x, y: w.y },
        items.filter((x) => x.key !== w.key),
        cols,
        rows,
      ),
    )
  }

  // Page-local cell under the cursor for an external drag-in, the footprint centred on the cursor.
  const cellFromClient = (clientX: number, clientY: number, w: number, h: number) => {
    const r = areaRef.current?.getBoundingClientRect()
    if (!r) return { x: 0, y: 0 }
    const s = r.width / width
    const lx = (clientX - r.left) / s - span(w) / 2
    const ly = (clientY - r.top) / s - span(h) / 2
    return { x: clampN(Math.round(lx / step), 0, cols - w), y: clampN(Math.round(ly / step), 0, rows - h) }
  }

  const ds = dropState
  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> is for form controls; this is a group of tiles
    <div
      id={id}
      ref={areaRef}
      className="lz-grid-canvas"
      role="group"
      aria-label={ariaLabel}
      style={boxVars(0, 0, width, span(rows))}
      onPointerLeave={() => {
        setDropCell(null)
        setHoverKey(null)
      }}
      onPointerMove={(e) => {
        const key = (e.target as HTMLElement).closest?.('[data-key]')?.getAttribute('data-key') ?? null
        setHoverKey((k) => (k === key ? k : key))
      }}
      onPointerDown={(e) => {
        const el = e.target as HTMLElement
        if (
          el === e.currentTarget ||
          el.classList.contains('lz-grid-canvas__guides') ||
          el.classList.contains('lz-grid-canvas__guide')
        )
          onSelect?.(null)
      }}
      onContextMenu={(e) => {
        if (!onContextMenu || dragKey) return
        e.preventDefault()
        const key = (e.target as HTMLElement).closest?.('[data-key]')?.getAttribute('data-key')
        const r = areaRef.current?.getBoundingClientRect()
        const s = screenScale()
        const at = (v: number, n: number) => clampN(Math.floor(v / s / step), 0, n - 1)
        onContextMenu(
          (key && items.find((w) => w.key === key)) || null,
          { x: at(e.clientX - (r?.left ?? 0), cols), y: at(e.clientY - (r?.top ?? 0), rows) },
          { clientX: e.clientX, clientY: e.clientY },
        )
      }}
      onDragOver={(e) => {
        if (!pendingItem) return
        e.preventDefault()
        const c = cellFromClient(e.clientX, e.clientY, pendingItem.w, pendingItem.h)
        // dragover fires every few ms — re-render only when the cell changes.
        setDropCell((p) => (p && p.x === c.x && p.y === c.y ? p : c))
      }}
      onDragLeave={(e) => {
        // Moving onto a child (a tile, the ghost) fires dragleave on the canvas too — only a real exit clears,
        // else the ghost blinks off and on (and the cursor flips to "no drop") on every crossing.
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropCell(null)
      }}
      onDrop={(e) => {
        if (!pendingItem) return
        e.preventDefault()
        const c = cellFromClient(e.clientX, e.clientY, pendingItem.w, pendingItem.h)
        setDropCell(null)
        onDropExternal?.(c.x, c.y)
      }}
    >
      {guides ? <GridLayer cols={cols} rows={rows} cell={cell} gap={gap} /> : null}
      <span id={instructionsId} className="lz-visually-hidden">
        {kb.instructions}
      </span>
      <span className="lz-visually-hidden" aria-live="polite">
        {kb.message}
      </span>

      {dropCell && pendingItem ? (
        <div
          className="lz-grid-canvas__placed"
          data-inert=""
          style={boxVars(dropCell.x * step, dropCell.y * step, span(pendingItem.w), span(pendingItem.h))}
        >
          <DropGhost
            ok
            width={span(pendingItem.w)}
            height={span(pendingItem.h)}
            label={sizeLabel(pendingItem.w, pendingItem.h)}
          />
        </div>
      ) : null}

      {/* Behind the tiles: the tile keeps covering its own cells and only the grown-into area shows green. */}
      {resizePreview ? (
        <div
          className="lz-grid-canvas__placed"
          style={boxVars(
            resizePreview.x * step,
            (resizePreview.y - pageBase) * step,
            span(resizePreview.w),
            span(resizePreview.h),
          )}
        >
          <DropGhost
            ok
            width={span(resizePreview.w)}
            height={span(resizePreview.h)}
            label={sizeLabel(resizePreview.w, resizePreview.h)}
          />
        </div>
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
            focusProps={kb.tileProps(w, instructionsId)}
            step={step}
            pageBase={pageBase}
            span={span}
            renderTile={renderTile}
            onPointerDown={onPointerDown}
            onRemove={onRemove}
            resizeEdges={resizeEdges(w)}
            rotate={active ? rotateOf(w) : undefined}
            live={liveTile?.(w)}
            onResizeHover={setResizePreview}
            onResizeCommit={(box) => commitResize(w, box)}
          />
        )
      })}

      {dragged ? (
        <>
          <div
            ref={ghostRef}
            className="lz-grid-canvas__ghost"
            style={{ ...boxVars(0, 0, span(dragged.w), span(dragged.h)), transform: ghostTransform() }}
          >
            <DropGhost ok={ds?.valid ?? true} width={span(dragged.w)} height={span(dragged.h)} label={ds?.label} />
          </div>
          {createPortal(
            <div ref={dragElRef} className="lz-grid-drag" style={boxVars(0, 0, span(dragged.w), span(dragged.h))}>
              <div className="lz-grid-drag__tile" data-invalid={ds && !ds.valid ? '' : undefined}>
                {renderTile(dragged, {
                  hover: false,
                  selected: false,
                  width: span(dragged.w),
                  height: span(dragged.h),
                })}
              </div>
            </div>,
            document.body,
          )}
        </>
      ) : null}
    </div>
  )
}
