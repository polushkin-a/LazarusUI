// What the grid page's controls set, shared by the React Native and the DOM grid: the phone's orientation, the
// cell size (how many columns and rows fit), and the collision rules every drop follows.
import { useState } from 'react'
import {
  type CollisionRules,
  type CompactMode,
  contentPages,
  DEFAULT_FRAME,
  dropNew,
  type DropRule,
  GRID_PAD,
  gapFor,
  gridDims,
  keepClear,
  maxPerPage,
  maxSize,
  overlaps,
  refitLayout,
  rotateFrame,
} from '@unspoken/vessel-ui-core'
import { DASH, type DemoItem } from './data'

export interface GridSettings {
  landscape: boolean
  /** Cell size, px. Bigger cells → fewer columns and rows in the same phone. */
  cell: number
  swap: boolean
  push: boolean
  compact: CompactMode
  respectLocked: boolean
  /** Custom rule: at most this many tiles on a page (0 = off). */
  perPage: number
  /** Custom rule: the page's top-left cell stays empty. */
  clearCorner: boolean
  /** Custom rule: tiles no bigger than 2×2. */
  small: boolean
}

export const GRID_DEFAULTS: GridSettings = {
  landscape: false,
  cell: 64,
  swap: true,
  push: true,
  compact: 'auto',
  respectLocked: true,
  perPage: 0,
  clearCorner: false,
  small: false,
}

/** The cell-size slider's range: 5×10 cells down to 3×6 in the portrait phone. */
export const CELL_RANGE = { min: 52, max: 88 }

/** The phone frame the grids fit into, its grid shape at this cell, and the gap. */
export function demoDims(s: GridSettings) {
  const frame = s.landscape ? rotateFrame(DEFAULT_FRAME) : DEFAULT_FRAME
  const { cols, rows } = gridDims(frame, s.cell)
  return {
    cols,
    rows,
    cell: s.cell,
    gap: gapFor(s.cell),
    width: frame.gridW - 2 * GRID_PAD,
    height: frame.gridH - 2 * GRID_PAD,
  }
}

/** The settings as `CollisionRules` — the built-in switches plus the custom rules that are on. */
export function demoRules(s: GridSettings): CollisionRules<DemoItem> {
  const custom: DropRule[] = []
  if (s.perPage > 0) custom.push(maxPerPage(s.perPage))
  if (s.clearCorner) custom.push(keepClear({ x: 0, y: 0, w: 1, h: 1 }))
  if (s.small) custom.push(maxSize(2, 2))
  return { swap: s.swap, push: s.push, compact: s.compact, respectLocked: s.respectLocked, custom }
}

/** The demo layout, re-fitted whenever the grid's shape changes (a cell-size step, a turn of the phone). */
export function useDemoLayout(cols: number, rows: number) {
  const [state, setState] = useState(() => ({ cols, rows, items: refitLayout(DASH, cols, rows, 8) }))
  let cur = state
  if (state.cols !== cols || state.rows !== rows) {
    cur = { cols, rows, items: refitLayout(state.items, cols, rows, state.rows) }
    setState(cur)
  }
  const setItems = (next: DemoItem[] | ((prev: DemoItem[]) => DemoItem[])) =>
    setState((p) => ({ ...p, items: typeof next === 'function' ? next(p.items) : next }))
  return [cur.items, setItems] as const
}

/**
 * Put `item` back where it was (an Undo) or, when that spot is taken or a rule refuses it, in the first free cell
 * a rule allows from `page` on — every placement goes through `dropNew`, so the rules hold here too. Null when
 * no page has room the rules allow.
 */
export function place(
  item: DemoItem,
  items: DemoItem[],
  page: number,
  cols: number,
  rows: number,
  rules: CollisionRules<DemoItem>,
  keepSpot = false,
): DemoItem[] | null {
  if (keepSpot) {
    const back = dropNew(item, items, cols, rows, rules)
    if (back) return back
  }
  const last = contentPages(items, rows)
  for (let p = page; p <= last; p++)
    for (let y = 0; y + item.h <= rows; y++)
      for (let x = 0; x + item.w <= cols; x++) {
        const at = { ...item, x, y: p * rows + y }
        if (items.some((o) => overlaps(o, at.x, at.y, at.w, at.h))) continue
        const out = dropNew(at, items, cols, rows, rules)
        if (out) return out
      }
  return null
}

/** A new 1×1 tile for the "Add" button, numbered after the ones this layout already has. */
export function newTile(items: DemoItem[]): DemoItem {
  const n = 1 + Math.max(0, ...items.map((w) => Number(/^new(\d+)$/.exec(w.key)?.[1] ?? 0)))
  return { key: `new${n}`, x: 0, y: 0, w: 1, h: 1, kind: 'action', label: `New ${n}`, icon: 'add' }
}
