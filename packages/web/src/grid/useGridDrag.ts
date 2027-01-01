// Pointer drag of the tile grid: press-and-hold (or, with a mouse or a pen, move 5px) lifts a tile, a plain click
// selects it, Ctrl/⌘-click activates it (on a Mac ⌘ alone: Ctrl-click is its right click). A finger that moves before the hold is up scrolls the page. Esc puts a lifted
// tile back; other fingers are ignored. The lifted tile follows the pointer in the top layer (./DragLayer), painted straight to the DOM (no
// re-render per move); the rest of the layout reflows live as the drop would leave it, and holding past the flip
// zone's edge turns the page. Every decision is @unspoken/vessel-ui-core, as for the keyboard (./useGridKeyboard).
import {
  type CollisionRules,
  EDGE_DWELL_MS,
  nextFlipPage,
  previewMove,
  sizeLabel,
  snapMove,
} from '@unspoken/vessel-ui-core'
import { clamp, onApple } from '@unspoken/vessel-ui-core/internal'
import { useLatest } from '@unspoken/vessel-ui-core/react'
import {
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { platform } from '../a11y'
import type { GridItem } from './types'

// After a held-edge flip, wait before the next one so a tile held at the edge advances one page at a time.
const FLIP_COOLDOWN_MS = 500
// Press-and-hold this long (or move 5px) to pick a tile up; a shorter click selects it.
const HOLD_MS = 500
// A finger holds a little less: before the browser takes the press for a long one of its own.
const TOUCH_HOLD_MS = 350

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
  /** A tile is pressed: whatever the keyboard holds is let go. */
  onPress: () => void
  /** The ghost's text where the drop won't land. Default `No room`. */
  noRoomLabel?: string
  /** The collision rules a drop follows (core `previewMove`). */
  rules?: CollisionRules<T>
}

/** What a press belongs to rather than to the tile it is in. */
const FIELD =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="slider"], [role="textbox"], [role="combobox"], [role="spinbutton"], .vsl-range__track'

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
  onPress,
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

  // Live drag geometry, kept in a ref and painted straight to the DOM — no re-render per move.
  const dragRef = useRef<null | {
    key: string
    /** The pointer that lifted it. */
    id: number
    /** The cell of the page it was lifted from: in cells, since their size may change under the hand. */
    x: number
    y: number
    /** Where the pointer was then, and how far it has gone (px of the grid, which may be CSS-scaled). */
    cx: number
    cy: number
    dx: number
    dy: number
  }>(null)
  const edgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const edgeRef = useRef(0)
  // A press still deciding between a click and a lift: its hold timer and window listeners, dropped on unmount.
  const pressEnd = useRef<(() => void) | null>(null)
  // Latest values for the window listeners / timer callbacks.
  const live = useLatest({ page, maxPage, items, onChange, onPageChange })

  type Drag = NonNullable<typeof dragRef.current>
  /** Where the lifted tile is, in px of the grid. */
  const spot = (d: Drag) => ({ px: d.x * step + d.dx, py: d.y * step + d.dy })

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
    const cur = d && items.find((w) => w.key === d.key)
    if (!d || !cur) return undefined
    const { px, py } = spot(d)
    const cx = clamp(Math.round(px / step), 0, cols - cur.w)
    const cy = clamp(Math.round(py / step), 0, rows - cur.h)
    return `translate(${cx * step}px, ${cy * step}px)`
  }

  const paint = () => {
    const d = dragRef.current
    if (!d) return
    const area = areaRef.current?.getBoundingClientRect()
    const s = screenScale()
    const { px, py } = spot(d)
    // The lifted tile is in the top layer (position: fixed): paint it in SCREEN coords.
    if (dragElRef.current) {
      dragElRef.current.style.transform = `translate(${(area?.left ?? 0) + px * s}px, ${(area?.top ?? 0) + py * s}px) scale(${s})`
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
  const dropFor = (d: Drag) => {
    const { items: all, page: p } = live.current
    const cur = all.find((w) => w.key === d.key)
    if (!cur) return null
    const { px, py } = spot(d)
    const box = snapMove(cur, px, py, step, p * rows, cols, rows)
    return { cur, box, ...previewMove(all, d.key, box, cols, rows, rules) }
  }
  // Re-preview when the hovered cell (or the page under it) changes — not on every pixel.
  const refreshPreview = (force = false) => {
    const d = dragRef.current
    if (!d) return
    const drop = dropFor(d)
    if (!drop) {
      // It was removed meanwhile: nothing is left to carry over the edge.
      setEdge(0)
      return setPreview(null)
    }
    const cell = `${live.current.page}:${drop.box.x}:${drop.box.y}`
    if (!force && cell === lastMoveCell.current) return
    lastMoveCell.current = cell
    const moved = drop.box.x !== drop.cur.x || drop.box.y !== drop.cur.y
    setPreview(moved ? drop.layout : null)
    setDropState({ valid: drop.valid, label: drop.valid ? sizeLabel(drop.cur.w, drop.cur.h) : noRoomLabel })
  }

  // ── Pick up: hold or move 5px; a plain click selects; Ctrl/⌘-click activates ──
  const onPointerDown = (e: ReactPointerEvent, w: T) => {
    if (e.button !== 0 || dragRef.current || pressEnd.current) return
    if (e.ctrlKey && onApple(platform())) return // a right click there: the menu comes
    e.stopPropagation()
    onPress()
    const activates = e.ctrlKey || e.metaKey
    // In a live tile's field the hand sets the cursor, selects text or slides: it takes no tile with it.
    const inside = (e.target as Element).closest(FIELD)
    const field = !activates && !!inside && e.currentTarget.contains(inside)
    if (!field) e.preventDefault()
    if (activates) {
      onActivate?.(w)
      return
    }
    // A locked tile never lifts: a press only selects it (its settings can unlock it).
    if (w.locked && !field) {
      onSelect?.(w.key)
      return
    }
    const sx = e.clientX
    const sy = e.clientY
    const id = e.pointerId
    const touch = e.pointerType === 'touch'
    if (touch && !field) keepStill(e.target as Element)
    let done = false
    const finish = () => {
      done = true
      pressEnd.current = null
      clearTimeout(timer)
      window.removeEventListener('pointermove', onWinMove)
      window.removeEventListener('pointerup', onWinUp)
      window.removeEventListener('pointercancel', onWinCancel)
      window.removeEventListener('pointerdown', onWinDown, true)
    }
    const timer = setTimeout(
      () => {
        if (done || field) return
        finish()
        handlers.current.lift(sx, sy, w.key, id)
      },
      touch ? TOUCH_HOLD_MS : HOLD_MS,
    )
    const onWinMove = (me: PointerEvent) => {
      if (me.pointerId !== id || field) return
      if (Math.abs(me.clientX - sx) > 5 || Math.abs(me.clientY - sy) > 5) {
        finish()
        if (touch) return
        handlers.current.lift(sx, sy, w.key, id)
        handlers.current.move(me) // a quick hand may let go before the next one
      }
    }
    const onWinUp = (ue: PointerEvent) => {
      if (ue.pointerId !== id) return
      finish()
      if (live.current.items.some((i) => i.key === w.key)) onSelect?.(w.key)
    }
    window.addEventListener('pointermove', onWinMove)
    window.addEventListener('pointerup', onWinUp)
    // The browser took the gesture over (a scroll, a system gesture): neither a select nor a lift.
    const onWinCancel = (ce: PointerEvent) => ce.pointerId === id && finish()
    window.addEventListener('pointercancel', onWinCancel)
    // Down again and never up: the list of a select took the release.
    const onWinDown = (de: PointerEvent) => de.pointerId === id && finish()
    window.addEventListener('pointerdown', onWinDown, true)
    pressEnd.current = finish
  }

  // Window listeners are attached synchronously on pick-up (a fast release must not slip past them) and call
  // through refs, so the re-renders a drag causes (page flips, live data) never re-bind them.
  const [win] = useState(() => {
    const own = (e: PointerEvent) => e.pointerId === dragRef.current?.id
    return {
      move: (e: PointerEvent) => own(e) && handlers.current.move(e),
      up: (e: PointerEvent) => own(e) && handlers.current.up(true),
      cancel: (e: PointerEvent) => own(e) && handlers.current.up(false),
      key: (e: KeyboardEvent) => {
        if (e.key !== 'Escape') return
        // The drag's own Esc: a dialog the grid is in stays open.
        e.preventDefault()
        e.stopPropagation()
        handlers.current.up(false)
      },
    }
  })
  const unbind = () => {
    window.removeEventListener('pointermove', win.move)
    window.removeEventListener('pointerup', win.up)
    window.removeEventListener('pointercancel', win.cancel)
    window.removeEventListener('keydown', win.key, true)
  }

  // Once a finger has lifted a tile, its moves mustn't scroll the page. The browser asks the element that was touched,
  // even when a page flip has taken it out; Safari only heeds a listener that was there before the touch.
  const [still] = useState(() => (e: Event) => {
    if (dragRef.current && e.cancelable) e.preventDefault()
  })
  const keepStill = (el: Element) => {
    el.addEventListener('touchmove', still, { passive: false })
    const off = () => el.removeEventListener('touchmove', still)
    el.addEventListener('touchend', off, { once: true })
    el.addEventListener('touchcancel', off, { once: true })
  }
  useEffect(() => {
    const area = areaRef.current
    area?.addEventListener('touchmove', still, { passive: false })
    return () => area?.removeEventListener('touchmove', still)
  }, [areaRef, still])

  // The tile as it is by now, not as it was pressed: it may have been moved, locked, taken away or left on another page.
  const lift = (cx: number, cy: number, key: string, id: number) => {
    const w = items.find((i) => i.key === key)
    if (!w || w.locked || Math.floor(w.y / rows) !== page) return
    dragRef.current = { key, id, x: w.x, y: w.y - pageBase, cx, cy, dx: 0, dy: 0 }
    lastMoveCell.current = ''
    setDragKey(w.key)
    onDragActiveChange?.(true, w.key)
    refreshPreview(true)
    window.addEventListener('pointermove', win.move)
    window.addEventListener('pointerup', win.up)
    window.addEventListener('pointercancel', win.cancel)
    window.addEventListener('keydown', win.key, true)
  }

  const onMove = (e: PointerEvent) => {
    const d = dragRef.current
    if (!d) return
    const s = screenScale()
    d.dx = (e.clientX - d.cx) / s
    d.dy = (e.clientY - d.cy) / s
    // Cross-page flip: hold the tile past the flip zone's edge (portrait: left/right, landscape: top/bottom).
    const zone = (flipZone?.() ?? areaRef.current)?.getBoundingClientRect()
    if (zone && live.current.items.some((w) => w.key === d.key)) {
      const [lo, hi, at] = vertical ? [zone.top, zone.bottom, e.clientY] : [zone.left, zone.right, e.clientX]
      setEdge(at > hi ? 1 : at < lo ? -1 : 0)
    }
    refreshPreview()
    paint()
  }

  // A cancelled gesture puts the tile back, and shows the page it is on; a release commits the previewed drop.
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
    const drop = d && dropFor(d)
    if (!drop) return
    // Commit exactly what the hover previewed — nothing under the red "No room" ghost (a rule refused the drop, or
    // the tile would be pushed off the page it was dropped on), as the keyboard drop and the ghost itself say.
    if (commit && drop.valid && (drop.box.x !== drop.cur.x || drop.box.y !== drop.cur.y))
      return live.current.onChange(drop.layout)
    const home = Math.floor(drop.cur.y / rows)
    if (home !== live.current.page) live.current.onPageChange(home)
  }

  const handlers = useLatest({ lift, move: onMove, up: onUp })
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
  // A flip mid-drag changes the page under a still cursor, live data the tiles around it, a new cell size the cell it is
  // over, and other rules what they allow: preview the drop anew.
  useEffect(() => {
    if (dragRef.current) refreshPreview(true)
  }, [page, items, cols, rows, step, rules])

  /** A tile is pressed or lifted. */
  const busy = () => !!(dragRef.current || pressEnd.current)
  return { busy, dragKey, dragged, preview, dropState, ghostRef, dragElRef, ghostTransform, screenScale, onPointerDown }
}
