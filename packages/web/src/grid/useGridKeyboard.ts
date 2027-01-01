'use client'
// Keyboard (and screen reader) control of the tile grid — the drag-and-drop that pointer users get, by keys:
// - Tab reaches the grid once (roving: the selected or last focused tile); arrows move focus from tile to tile;
// - Enter selects the tile (opens its settings);
// - Space picks it up: arrows move it a cell, Page Up / Page Down a page, Space or Enter drops it where the preview
//   shows (the rest of the layout reflows live, as for a drag), Esc puts it back and returns to its page;
// - Shift + arrows resize it one cell (→ / ↓ grow, ← / ↑ shrink), R turns it a quarter, Delete removes it.
// Every step is announced through a polite live region. Geometry is @unspoken/vessel-ui-core, as for the pointer.
import {
  type Box,
  type CollisionRules,
  type Edge,
  previewMove,
  resizeStep,
  rotateStep,
  sizeLabel,
  type Labels,
} from '@unspoken/vessel-ui-core'
import { clamp } from '@unspoken/vessel-ui-core/internal'
import { type KeyboardEvent, type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { chord, focusVisible } from '../a11y'
import type { GridItem } from './types'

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
  labels: Labels['grid']
}

/** Keys that act once, however long they are held. */
const ONCE = new Set([' ', 'Enter', 'Delete', 'Backspace', 'r', 'R'])

export function useGridKeyboard<T extends GridItem>(o: Options<T>) {
  const L = o.labels
  const [focusKey, setFocusKey] = useState<string | null>(null)
  // A tile held from the keyboard: where it would land, and the layout that would leave (core `previewMove`).
  const [picked, setHeld] = useState<{ key: string; to: { x: number; y: number } } | null>(null)
  // Worked out from the layout as it is now: tiles that change while this one is held (live data, a settings panel) are
  // shown and kept, not put back as they were at the last arrow key. A held tile that is removed is held no more.
  const held = useMemo(() => {
    if (!picked || !o.items.some((i) => i.key === picked.key)) return null
    const p = previewMove(o.items, picked.key, picked.to, o.cols, o.rows, o.rules)
    // With no room there it still shows where it is, over the tiles in its way: it may be on another page by now.
    const over = () => o.items.map((i) => (i.key === picked.key ? { ...i, ...picked.to } : i))
    return { ...picked, layout: p.valid ? p.layout : over(), valid: p.valid }
  }, [picked, o.items, o.cols, o.rows, o.rules])
  const [message, setMessage] = useState('')
  // For good: an undo that brings it back does not put it in the hand again.
  if (picked && !held) {
    setHeld(null)
    setMessage(L.cancelled)
  }
  const name = (w: T) => L.tile(w.name ?? w.key, sizeLabel(w.w, w.h))
  const pageOf = (y: number) => Math.floor(y / o.rows)
  const onPage = (w: T) => pageOf(w.y) === o.page
  const order = o.items.filter(onPage).sort((a, b) => a.y - b.y || a.x - b.x)

  // The one tab stop: the held tile, the focused one, else the selected one, else the first on the page.
  const stop =
    held?.key ?? [focusKey, o.selectedKey].find((k) => k && order.some((w) => w.key === k)) ?? order[0]?.key ?? null

  const focusTile = (key: string | undefined) =>
    key !== undefined && o.area.current?.querySelector<HTMLElement>(`[data-key="${CSS.escape(key)}"]`)?.focus()

  // The tile the keyboard is on (on the tile itself or a button of it) and its place on the page. The tile may leave the
  // page under it: carried or dragged away, saved only later, removed. The focus goes back to it once it is shown again,
  // or, if it is gone for good, to the one that took its place; not if the user has turned to something else meanwhile.
  const at = useRef<{ key: string; place: number } | null>(null)
  useEffect(() => {
    const me = at.current
    if (!me) return
    const place = order.findIndex((w) => w.key === me.key)
    if (place >= 0) me.place = place
    if (document.activeElement !== document.body) {
      if (!o.area.current?.contains(document.activeElement)) at.current = null
    } else if (o.items.some((w) => w.key === me.key)) focusTile(me.key)
    else focusTile(order[Math.min(me.place, order.length - 1)]?.key)
  })

  const hold = (w: T, to: { x: number; y: number }) => {
    const p = previewMove(o.items, w.key, to, o.cols, o.rows, o.rules)
    setHeld({ key: w.key, to })
    const local = to.y - pageOf(to.y) * o.rows
    setMessage(`${L.at(to.x + 1, local + 1, pageOf(to.y) + 1)}.${p.valid ? '' : ` ${L.noRoomHere}`}`)
  }
  const drop = (commit: boolean) => {
    if (!held) return
    const w = o.items.find((i) => i.key === held.key)
    if (commit && w && !held.valid) return setMessage(L.noRoomHere)
    setHeld(null)
    if (!commit || !w) {
      if (w && !onPage(w)) o.onPageChange(pageOf(w.y))
      return setMessage(L.cancelled)
    }
    if (held.to.x !== w.x || held.to.y !== w.y) o.onChange(held.layout)
    setMessage(L.dropped(name(w)))
  }

  const onKeyDown = (e: KeyboardEvent, w: T) => {
    // Keys inside the tile (its ✕, a live tile's controls) are theirs.
    if (e.target !== e.currentTarget || chord(e)) return
    const k = e.key
    // Held down, these would pick up and drop in turn, or empty the page tile by tile.
    if (e.repeat && ONCE.has(k)) return e.preventDefault()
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
      if (w.locked) return setMessage(L.tileLocked(name(w)))
      const [edge, dir] = RESIZE[k]
      const others = o.items.filter((i) => i.key !== w.key)
      const box = resizeStep(w, edge, dir, o.allowedSizes(w), others, o.cols, o.rows)
      if (!box || !o.onResize(w, box)) return setMessage(L.noRoomHere)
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
      if (w.locked) return setMessage(L.tileLocked(name(w)))
      setMessage(L.pickedUp(name(w)))
      setHeld({ key: w.key, to: { x: w.x, y: w.y } })
    } else if ((k === 'r' || k === 'R') && o.canRotate?.(w)) {
      e.preventDefault()
      if (w.locked) return setMessage(L.tileLocked(name(w)))
      const others = o.items.filter((i) => i.key !== w.key)
      const box = rotateStep(w, o.allowedSizes(w), others, o.cols, o.rows)
      if (!box || !o.onResize(w, box)) return setMessage(L.noRoomHere)
      setMessage(L.resized(name(w), sizeLabel(box.w, box.h)))
    } else if ((k === 'Delete' || k === 'Backspace') && o.onRemove && !w.locked) {
      e.preventDefault()
      o.onRemove(w.key)
    }
  }

  /** Props for a tile's focusable wrapper. `busy`: the pointer has a tile, and the keys wait: there is one hand. */
  const tileProps = (w: T, instructionsId: string, busy: () => boolean) => ({
    tabIndex: w.key === stop ? 0 : -1,
    // A group, not a button: the tile may hold controls of its own, and its badges and pads are buttons too.
    role: 'group' as const,
    'aria-roledescription': L.kind,
    'aria-label': name(w),
    'aria-describedby': instructionsId,
    onKeyDown: (e: KeyboardEvent) => busy() || onKeyDown(e, w),
    onFocus: (e: { target: EventTarget; currentTarget: EventTarget }) => {
      if (e.target === e.currentTarget) setFocusKey(w.key)
      // A mouse that presses a button of the tile leaves the keyboard where it was.
      if (e.target === e.currentTarget || focusVisible(e.target as Element))
        at.current = { key: w.key, place: order.indexOf(w) }
    },
    onBlur: (e: { relatedTarget: EventTarget | null; currentTarget: EventTarget }) => {
      if ((e.currentTarget as Element).contains(e.relatedTarget as Node | null)) return
      at.current = null
      // From whichever tile the focus leaves the grid.
      if (held && !o.area.current?.contains(e.relatedTarget as Node | null)) drop(false)
      setFocusKey((k) => (k === w.key ? null : k))
    },
  })

  return { held, focusKey, message, tileProps, instructions: L.instructions, letGo: () => drop(false) }
}
