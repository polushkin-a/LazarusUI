// Pointer drag of the tile grid: press-and-hold (or move 5px) lifts a tile, a plain click selects it, Ctrl/⌘-click
// activates it. The lifted tile follows the pointer in the top layer (./DragLayer), painted straight to the DOM (no
// re-render per move); the rest of the layout reflows live as the drop would leave it, and holding past the flip
// zone's edge turns the page. Every decision is @vessel-ui/core, as for the keyboard (./useGridKeyboard).
import { type CollisionRules, EDGE_DWELL_MS, nextFlipPage, previewMove, sizeLabel, snapMove } from '@vessel-ui/core'
import { clamp } from '@vessel-ui/core/internal'
import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import type { GridItem } from './types'

// After a held-edge flip, wait before the next one so a tile held at the edge advances one page at a time.
const FLIP_COOLDOWN_MS = 500
// Press-and-hold this long (or move 5px) to pick a tile up; a shorter click selects it.
const HOLD_MS = 500

interface Options<T extends GridItem> {
  area: RefObject<HTMLElement | null>
  items: T[]
  cols: number
  rows: number
  page: number
  maxPage: number
  /** Cell + gap, in px. */
  step: number
  /** The grid's own width in px (the canvas may be CSS-scaled on screen). */
  width: number
  vertical: boolean
  flipZone?: () => Element | null
  onChange: (next: T[]) => void
  onPageChange: (page: number) => void
  onSelect?: (key: string | null) => void
  onActivate?: (item: T) => void
  onDragActiveChange?: (active: boolean, key?: string) => void
  /** The ghost's text where the drop won't land. Default `No room`. */
  noRoomLabel?: string
  /** The collision rules a drop follows (core `previewMove`). */
  rules?: CollisionRules<T>
}

export function useGridDrag<T extends GridItem>({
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
  onPageChange,
  onSelect,
  onActivate,
  onDragActiveChange,
  noRoomLabel = 'No room',
  rules,
}: Options<T>) {
  const dragElRef = useRef<HTMLDivElement>(null)
  const ghostRef = useRef<HTMLDivElement>(null)

  const [dragKey, setDragKey] = useState<string | null>(null)
  // Will the live drop land? Green ghost + size, or red "No room".
  const [dropState, setDropState] = useState<{ valid: boolean; label: string } | null>(null)
  // Live reflow: while a tile hovers a cell, the rest of the layout is drawn as the drop would leave it
  // (core `previewMove` — the same resolveAndFit the drop commits), so neighbours slide aside during the hover.
  const [preview, setPreview] = useState<T[] | null>(null)
  const lastMoveCell = useRef('')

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
  // A press still deciding between a click and a lift: its hold timer and window listeners, dropped on unmount.
  const pressEnd = useRef<(() => void) | null>(null)
  // Latest values for the window listeners / timer callbacks.
  const live = useRef({ page, maxPage, items, onChange, onPageChange })
  live.current = { page, maxPage, items, onChange, onPageChange }

  const pageBase = page * rows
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
    const cx = clamp(Math.round(d.px / step), 0, cols - cur.w)
    const cy = clamp(Math.round(d.py / step), 0, rows - cur.h)
    return `translate(${cx * step}px, ${cy * step}px)`
  }

  const paint = () => {
    const d = dragRef.current
    if (!d) return
    const area = areaRef.current?.getBoundingClientRect()
    const s = screenScale()
    // The lifted tile is in the top layer (position: fixed): paint it in SCREEN coords.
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
    return { cur, box, ...previewMove(all, d.key, box, cols, rows, rules) }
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
    setDropState({ valid: drop.valid, label: drop.valid ? sizeLabel(drop.cur.w, drop.cur.h) : noRoomLabel })
  }

  // ── Pick up: hold or move 5px; a plain click selects; Ctrl/⌘-click activates ──
  const onPointerDown = (e: ReactPointerEvent, w: T) => {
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
      pressEnd.current = null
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
    pressEnd.current = finish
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
    // Commit exactly what the hover previewed — nothing under the red "No room" ghost (a rule refused the drop, or
    // the tile would be pushed off the page it was dropped on), as the keyboard drop and the ghost itself say.
    const drop = dropFor(d)
    if (!drop?.valid || (drop.box.x === drop.cur.x && drop.box.y === drop.cur.y)) return
    live.current.onChange(drop.layout)
  }

  handlers.current = { move: onMove, up: onUp }
  // Unmounting mid-drag: drop the listeners and any pending flip.
  useEffect(
    () => () => {
      pressEnd.current?.()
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

  return { dragKey, dragged, preview, dropState, ghostRef, dragElRef, ghostTransform, screenScale, onPointerDown }
}
