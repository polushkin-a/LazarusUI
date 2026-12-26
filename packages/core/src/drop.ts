/**
 * Drops under rules: where a dragged, resized or new tile lands and what the tiles in its way do, with every
 * built-in rule switchable and room for rules of your own. Both grids preview with `previewMove` while a tile
 * hovers and commit exactly that layout, so a rule refuses the drop the same way on touch and with a mouse.
 */
import { type Box, type CompactMode, canSwap, contentPages, fitsGrid, overlaps, resolveAndFit } from './collision'

/** A tile the drop rules place: a stable key, its footprint and whether it is pinned. */
export type DropItem = Box & { key: string; locked?: boolean }

/** What a custom rule sees: the tile at its new place and size, where it came from, and both whole layouts. */
export interface DropContext<T extends DropItem = DropItem> {
  /** The tile being placed, at its new place and size. */
  moved: T
  /** Its box before the drop (a new tile: the same as `moved`). */
  from: Box
  /** The layout before the drop (a new tile is not in it yet). */
  before: T[]
  /** The layout the built-in rules leave, `moved` included. */
  after: T[]
  cols: number
  rows: number
}

/** A rule of your own: false refuses the drop (the red "No room" ghost; nothing moves). */
export type DropRule<T extends DropItem = DropItem> = (ctx: DropContext<T>) => boolean

/** The collision rules a drop follows. Every field is optional; leave one out for its default. */
export interface CollisionRules<T extends DropItem = DropItem> {
  /** One tile in the way trades places with the dragged one when it fits where that came from. Default true. */
  swap?: boolean
  /** Tiles in the way step aside, each to its nearest free cell. Off: a drop onto another tile is refused unless
   * it swaps. Default true. */
  push?: boolean
  /** Closing the gaps a drop leaves: only when that saves a page (`auto`, default), every time, or never. */
  compact?: CompactMode
  /** Locked tiles stay put: a drop that would shift one is refused, and a locked tile can't be moved. Default true. */
  respectLocked?: boolean
  /** Your own rules, checked on the layout the built-in ones leave; any false refuses the drop. */
  custom?: DropRule<T>[]
}

/** The built-in rules' defaults — what a grid does with no `rules`. */
export const DEFAULT_RULES = { swap: true, push: true, compact: 'auto', respectLocked: true } as const

/**
 * Place `moved` (it used to be `from`) among `others` under `rules`: the whole new layout, or null when a rule
 * refuses the drop or `moved` does not lie fully inside one page of the grid. `before` is the layout handed to custom
 * rules and the locked check.
 */
export function applyRules<T extends DropItem>(
  moved: T,
  from: Box,
  others: T[],
  before: T[],
  cols: number,
  rows: number,
  rules: CollisionRules<T> = {},
): T[] | null {
  if (!fitsGrid(moved, cols, rows)) return null
  // Not a spread: an explicit `undefined` (`{ push: undefined }`, from a prop left unset) must fall back too.
  const r = {
    swap: rules.swap ?? DEFAULT_RULES.swap,
    push: rules.push ?? DEFAULT_RULES.push,
    compact: rules.compact ?? DEFAULT_RULES.compact,
    respectLocked: rules.respectLocked ?? DEFAULT_RULES.respectLocked,
  }
  if (!r.push) {
    const hits = others.filter((o) => overlaps(o, moved.x, moved.y, moved.w, moved.h))
    const [hit] = hits
    if (hit && (hits.length > 1 || !(r.swap && canSwap(hit, moved, from, others, cols, rows)))) return null
  }
  const after = resolveAndFit(moved, from, others, cols, rows, {
    swap: r.swap,
    compact: r.compact,
    fixed: r.respectLocked ? (w) => !!w.locked : undefined, // a re-pack closes gaps around a locked tile
  })
  if (r.respectLocked && shiftsLocked(before, after)) return null
  const ctx = { moved, from, before, after, cols, rows }
  return (rules.custom ?? []).every((rule) => rule(ctx)) ? after : null
}

/**
 * The live drop preview while a tile is dragged or resized: the whole layout as it would be if tile `key` landed
 * at `to` (absolute cells; `w` / `h` for a new size, else its own) — exactly what the drop commits, so neighbours can
 * slide aside during the hover and the drop changes nothing more. `valid` is false when a rule refuses the drop
 * or `to` reaches past the grid (`layout` is then `items` as they are) or when the tile itself would be pushed off
 * `to`'s page (no room there) — the red "No room" ghost.
 */
export function previewMove<T extends DropItem>(
  items: T[],
  key: string,
  to: { x: number; y: number; w?: number; h?: number },
  cols: number,
  rows: number,
  rules: CollisionRules<T> = {},
): { layout: T[]; valid: boolean } {
  const cur = items.find((w) => w.key === key)
  const respect = rules.respectLocked ?? DEFAULT_RULES.respectLocked
  if (!cur || (respect && cur.locked)) return { layout: items, valid: false }
  const moved = { ...cur, x: to.x, y: to.y, w: to.w ?? cur.w, h: to.h ?? cur.h }
  const others = items.filter((w) => w.key !== key)
  const layout = applyRules(moved, cur, others, items, cols, rows, rules)
  if (!layout) return { layout: items, valid: false }
  const me = layout.find((w) => w.key === key) as T
  return { layout, valid: Math.floor(me.y / rows) === Math.floor(to.y / rows) }
}

/**
 * Drop a NEW tile (dropped from outside, pasted) at absolute cell `item.x/y`, pushing the tiles it lands on aside like
 * any drop — or null when a rule refuses it (e.g. it would shift a locked tile) or it reaches past the grid, so the
 * caller puts it somewhere free.
 */
export function dropNew<T extends DropItem>(
  item: T,
  items: T[],
  cols: number,
  rows: number,
  rules: CollisionRules<T> = {},
): T[] | null {
  return applyRules(item, item, items, items, cols, rows, rules)
}

/** A one-cell direction: left / right / up / down. */
export type MoveDir = 'left' | 'right' | 'up' | 'down'

/**
 * Where tile `key` goes when it is moved without a pointer (a key, a screen-reader action): the nearest cell of its
 * page in that direction whose drop the rules allow — past a place with no room, not stuck in front of it. Null when
 * there is none.
 */
export function moveStep<T extends DropItem>(
  items: T[],
  key: string,
  dir: MoveDir,
  cols: number,
  rows: number,
  rules: CollisionRules<T> = {},
): Box | null {
  const cur = items.find((w) => w.key === key)
  if (!cur) return null
  const dx = dir === 'left' ? -1 : dir === 'right' ? 1 : 0
  const dy = dir === 'up' ? -1 : dir === 'down' ? 1 : 0
  const page = Math.floor(cur.y / rows)
  let to = { x: cur.x + dx, y: cur.y + dy, w: cur.w, h: cur.h }
  while (fitsGrid(to, cols, rows) && Math.floor(to.y / rows) === page) {
    if (previewMove(items, key, to, cols, rows, rules).valid) return to
    to = { ...to, x: to.x + dx, y: to.y + dy }
  }
  return null
}

/**
 * Where tile `key` goes when it is sent a page on (`dir` 1) or back (-1): the same place there, else the nearest one
 * whose drop the rules allow. One fresh page past the last is open, as to a drag. Null when there is no such page or
 * no room on it.
 */
export function movePage<T extends DropItem>(
  items: T[],
  key: string,
  dir: 1 | -1,
  cols: number,
  rows: number,
  rules: CollisionRules<T> = {},
): Box | null {
  const cur = items.find((w) => w.key === key)
  if (!cur) return null
  const page = Math.floor(cur.y / rows) + dir
  if (page < 0 || page > contentPages(items, rows)) return null
  const local = cur.y % rows
  const cells = Array.from({ length: cols * rows }, (_, i) => ({ x: i % cols, y: Math.floor(i / cols) }))
  const far = (c: { x: number; y: number }) => Math.abs(c.x - cur.x) + Math.abs(c.y - local)
  const spot = cells
    .sort((a, b) => far(a) - far(b))
    .find((c) => previewMove(items, key, { x: c.x, y: page * rows + c.y }, cols, rows, rules).valid)
  return spot ? { x: spot.x, y: page * rows + spot.y, w: cur.w, h: cur.h } : null
}

/** Whether `after` puts any tile that's locked in `before` somewhere else (or drops it). */
export function shiftsLocked<T extends DropItem>(before: T[], after: T[]): boolean {
  return before.some((b) => {
    if (!b.locked) return false
    const a = after.find((w) => w.key === b.key)
    return !a || a.x !== b.x || a.y !== b.y || a.w !== b.w || a.h !== b.h
  })
}

// ── Ready-made custom rules (pass them in `rules.custom`, or write your own `DropRule`) ──

/** At most `n` tiles on a page: a drop may not leave a page fuller than that — or, on a page that already holds
 * more, fuller than it was. */
export const maxPerPage =
  (n: number): DropRule =>
  ({ before, after, rows }) => {
    const perPage = (layout: Box[]) => {
      const count = new Map<number, number>()
      for (const w of layout) count.set(Math.floor(w.y / rows), (count.get(Math.floor(w.y / rows)) ?? 0) + 1)
      return count
    }
    const was = perPage(before)
    return [...perPage(after)].every(([page, c]) => c <= Math.max(n, was.get(page) ?? 0))
  }

/** A reserved zone: no tile may come to cover `area` (page-local cells) on any page. Tiles already over it when
 * the rule is set stay until they are moved. */
export const keepClear =
  (area: Box): DropRule =>
  ({ before, after, rows }) =>
    after.every(
      (w) =>
        !overlaps(area, w.x, w.y % rows, w.w, w.h) ||
        before.some((b) => b.key === w.key && b.x === w.x && b.y === w.y && b.w === w.w && b.h === w.h),
    )

/** Tiles no bigger than `w`×`h` cells. */
export const maxSize =
  (w: number, h: number): DropRule =>
  ({ moved }) =>
    moved.w <= w && moved.h <= h
