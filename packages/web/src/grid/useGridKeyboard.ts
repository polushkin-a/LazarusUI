'use client'
// Keyboard (and screen reader) control of the tile grid — the drag-and-drop that pointer users get, by keys:
// - Tab reaches the grid once (roving: the selected or last focused tile); arrows move focus from tile to tile;
// - Enter selects the tile (opens its settings);
// - Space picks it up: arrows move it a cell, Page Up / Page Down a page, Space or Enter drops it where the preview
//   shows (the rest of the layout reflows live, as for a drag), Esc puts it back;
// - Shift + arrows resize it one cell (→ / ↓ grow, ← / ↑ shrink), R turns it a quarter, Delete removes it.
// Every step is announced through a polite live region. Geometry is @vessel-ui/core, as for the pointer.
import {
  type Box,
  type CollisionRules,
  clamp,
  type Edge,
  previewMove,
  resizeStep,
  rotateStep,
  sizeLabel,
} from '@vessel-ui/core'
import { type KeyboardEvent, type RefObject, useEffect, useState } from 'react'
import type { GridItem } from './types'

/** Texts the keyboard grid speaks and shows (i18n). */
export interface GridKeyboardLabels {
  /** A tile's accessible name. Default `<key>, <w>×<h>`. */
  tile?: (key: string, size: string) => string
  /** How to operate a tile, read after its name. */
  instructions?: string
  pickedUp?: (tile: string) => string
  /** Where a held tile is (1-based column, row and page). */
  at?: (col: number, row: number, page: number) => string
  noRoom?: string
  dropped?: (tile: string) => string
  cancelled?: string
  resized?: (tile: string, size: string) => string
  locked?: (tile: string) => string
}

const EN: Required<GridKeyboardLabels> = {
  tile: (key, size) => `${key}, ${size}`,
  instructions:
    'Enter selects. Space picks it up; arrows move it, Page Up and Page Down change page, Space drops, Escape cancels. ' +
    'Shift with arrows resizes, R rotates, Delete removes.',
  pickedUp: (t) => `${t} picked up.`,
  at: (c, r, p) => `Column ${c}, row ${r}, page ${p}.`,
  noRoom: 'No room here.',
  dropped: (t) => `${t} dropped.`,
  cancelled: 'Move cancelled.',
  resized: (t, s) => `${t} is now ${s}.`,
  locked: (t) => `${t} is locked.`,
}

const STEP: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}
// Shift + arrow → the edge it moves and which way: → / ↓ push the east / south edge out, ← / ↑ pull it in.
const RESIZE: Record<string, [Edge, 1 | -1]> = {
  ArrowRight: ['e', 1],
  ArrowLeft: ['e', -1],
  ArrowDown: ['s', 1],
  ArrowUp: ['s', -1],
}

interface Options<T extends GridItem> {
  area: RefObject<HTMLElement | null>
  items: T[]
  cols: number
  rows: number
  page: number
  maxPage: number
  selectedKey: string | null
  allowedSizes: (item: T) => [number, number][]
  canRotate?: (item: T) => boolean
  onChange: (next: T[]) => void
  onPageChange: (page: number) => void
  onSelect?: (key: string | null) => void
  onRemove?: (key: string) => void
  /** Commit a one-cell resize / rotation (the canvas resolves it like a pointer resize); false if a rule refused it. */
  onResize: (item: T, box: Box) => boolean
  /** The collision rules a move follows (core `previewMove`). */
  rules?: CollisionRules<T>
  labels?: GridKeyboardLabels
}

export function useGridKeyboard<T extends GridItem>(o: Options<T>) {
  const L = { ...EN, ...o.labels }
  const [focusKey, setFocusKey] = useState<string | null>(null)
  // A tile held from the keyboard: where it would land, and the layout that would leave (core `previewMove`).
  const [held, setHeld] = useState<{ key: string; to: { x: number; y: number }; layout: T[]; valid: boolean } | null>(
    null,
  )
  const [message, setMessage] = useState('')
  const name = (w: T) => L.tile(w.key, sizeLabel(w.w, w.h))
  const pageOf = (y: number) => Math.floor(y / o.rows)
  const onPage = (w: T) => pageOf(w.y) === o.page
  const order = o.items.filter(onPage).sort((a, b) => a.y - b.y || a.x - b.x)

  // The one tab stop: the focused tile, else the selected one, else the first on the page.
  const stop = [focusKey, o.selectedKey].find((k) => k && order.some((w) => w.key === k)) ?? order[0]?.key ?? null

  const focusTile = (key: string) =>
    o.area.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus()
  // A held tile carried to another page re-mounts there: keep the keyboard on it.
  useEffect(() => {
    if (held) focusTile(held.key)
  }, [o.page])

  const hold = (w: T, to: { x: number; y: number }) => {
    const p = previewMove(o.items, w.key, to, o.cols, o.rows, o.rules)
    setHeld({ key: w.key, to, layout: p.layout, valid: p.valid })
    const local = to.y - pageOf(to.y) * o.rows
    setMessage(`${L.at(to.x + 1, local + 1, pageOf(to.y) + 1)}${p.valid ? '' : ` ${L.noRoom}`}`)
  }
  const drop = (commit: boolean) => {
    if (!held) return
    const w = o.items.find((i) => i.key === held.key)
    if (!commit || !w) {
      setHeld(null)
      return setMessage(L.cancelled)
    }
    // Worked out again from the layout as it is now: tiles changed while this one was held (live data, the settings
    // panel) are kept, not put back as they were at the last arrow key.
    const p = previewMove(o.items, held.key, held.to, o.cols, o.rows, o.rules)
    if (!p.valid) {
      setHeld({ ...held, layout: p.layout, valid: false })
      return setMessage(L.noRoom)
    }
    setHeld(null)
    if (held.to.x !== w.x || held.to.y !== w.y) o.onChange(p.layout)
    setMessage(L.dropped(name(w)))
  }

  const onKeyDown = (e: KeyboardEvent, w: T) => {
    if (e.target !== e.currentTarget) return // keys inside the tile (its ✕, a live tile's controls) are theirs
    const k = e.key
    if (held) {
      const cur = o.items.find((i) => i.key === held.key) ?? w
      if (STEP[k]) {
        const [dx, dy] = STEP[k]
        const base = pageOf(held.to.y) * o.rows
        const x = clamp(held.to.x + dx, 0, o.cols - cur.w)
        const y = clamp(held.to.y + dy, base, base + o.rows - cur.h)
        hold(cur, { x, y })
      } else if (k === 'PageDown' || k === 'PageUp') {
        const p = clamp(pageOf(held.to.y) + (k === 'PageDown' ? 1 : -1), 0, o.maxPage)
        if (p === pageOf(held.to.y)) return e.preventDefault()
        hold(cur, { x: held.to.x, y: p * o.rows + (held.to.y % o.rows) })
        o.onPageChange(p)
      } else if (k === ' ' || k === 'Enter') drop(true)
      else if (k === 'Escape') drop(false)
      else if (k !== 'Tab') return
      if (k !== 'Tab') e.preventDefault()
      return
    }
    if (e.shiftKey && RESIZE[k]) {
      e.preventDefault()
      if (w.locked) return setMessage(L.locked(name(w)))
      const [edge, dir] = RESIZE[k]
      const others = o.items.filter((i) => i.key !== w.key)
      const box = resizeStep(w, edge, dir, o.allowedSizes(w), others, o.cols, o.rows)
      if (!box || !o.onResize(w, box)) return setMessage(L.noRoom)
      setMessage(L.resized(name(w), sizeLabel(box.w, box.h)))
    } else if (STEP[k]) {
      e.preventDefault()
      const i = order.findIndex((t) => t.key === w.key)
      const next = order[i + (STEP[k][0] + STEP[k][1] > 0 ? 1 : -1)]
      if (next) focusTile(next.key)
    } else if (k === 'Home' || k === 'End') {
      e.preventDefault()
      const t = k === 'Home' ? order[0] : order[order.length - 1]
      if (t) focusTile(t.key)
    } else if (k === 'Enter') {
      e.preventDefault()
      o.onSelect?.(w.key)
    } else if (k === ' ') {
      e.preventDefault()
      if (w.locked) return setMessage(L.locked(name(w)))
      setMessage(L.pickedUp(name(w)))
      const p = previewMove(o.items, w.key, w, o.cols, o.rows, o.rules)
      setHeld({ key: w.key, to: { x: w.x, y: w.y }, layout: p.layout, valid: p.valid })
    } else if ((k === 'r' || k === 'R') && !e.ctrlKey && !e.metaKey && o.canRotate?.(w)) {
      e.preventDefault()
      if (w.locked) return setMessage(L.locked(name(w)))
      const others = o.items.filter((i) => i.key !== w.key)
      const box = rotateStep(w, o.allowedSizes(w), others, o.cols, o.rows)
      if (!box || !o.onResize(w, box)) return setMessage(L.noRoom)
      setMessage(L.resized(name(w), sizeLabel(box.w, box.h)))
    } else if ((k === 'Delete' || k === 'Backspace') && o.onRemove && !w.locked) {
      e.preventDefault()
      const i = order.findIndex((t) => t.key === w.key)
      const next = order[i + 1] ?? order[i - 1]
      o.onRemove(w.key)
      if (next) requestAnimationFrame(() => focusTile(next.key))
    }
  }

  /** Props for a tile's focusable wrapper. */
  const tileProps = (w: T, instructionsId: string) => ({
    tabIndex: w.key === stop ? 0 : -1,
    // A group, not a button: the tile may hold controls of its own, and its badges and pads are buttons too.
    role: 'group' as const,
    'aria-roledescription': 'tile',
    'aria-label': name(w),
    'aria-describedby': instructionsId,
    onKeyDown: (e: KeyboardEvent) => onKeyDown(e, w),
    onFocus: (e: { target: EventTarget; currentTarget: EventTarget }) => {
      if (e.target === e.currentTarget) setFocusKey(w.key)
    },
    onBlur: (e: { relatedTarget: EventTarget | null; currentTarget: EventTarget }) => {
      if ((e.currentTarget as Element).contains(e.relatedTarget as Node | null)) return
      if (held?.key === w.key && !o.area.current?.contains(e.relatedTarget as Node | null)) drop(false)
      setFocusKey((k) => (k === w.key ? null : k))
    },
  })

  return { held, focusKey, message, tileProps, instructions: L.instructions }
}
