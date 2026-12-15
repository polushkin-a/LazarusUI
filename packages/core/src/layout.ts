/**
 * Gesture-commit math — turning a freely dragged / resized tile into the whole grid cell it lands on.
 * Composes the placement primitives (collision.ts) and geometry (grid.ts) into the two decisions a
 * drag ends with: where a MOVE drops, and what a RESIZE snaps to. Shared verbatim by the PC canvas and
 * the phone so a gesture resolves identically on both — the clients own only the pointer plumbing, not
 * the arithmetic. All coordinates are ABSOLUTE whole cells (a page is `rows` tall; page = floor(y/rows)).
 */
import { type Box, nearestAllowed, overlaps } from './collision'
import { clamp } from './math'

/** The edge grabbed on a resize. Growing that edge anchors the opposite one. */
export type ResizeEdge = 'n' | 'e' | 's' | 'w'

/** The page (0-based) a given absolute row sits on — pages are `rows` tall. */
export const pageOf = (y: number, rows: number): number => Math.floor(y / rows)

/** Clamp a page flip to the valid range — the shared "hold-at-edge advances one page" step. */
export const nextFlipPage = (page: number, dir: number, maxPage: number): number => clamp(page + dir, 0, maxPage)

/**
 * Where a freely-dragged tile drops: snap its live top-left (page-local px) to the nearest whole cell,
 * clamped inside the grid, and re-absolutise the row via `pageBase`. Width/height are unchanged.
 */
export function snapMove(
  cur: Box,
  pxLocal: number,
  pyLocal: number,
  step: number,
  pageBase: number,
  cols: number,
  rows: number,
): Box {
  const x = clamp(Math.round(pxLocal / step), 0, cols - cur.w)
  const yLocal = clamp(Math.round(pyLocal / step), 0, rows - cur.h)
  return { x, y: pageBase + yLocal, w: cur.w, h: cur.h }
}

/**
 * What a resize snaps to: the nearest ALLOWED footprint to the freely-dragged size (`rawW`×`rawH` in
 * whole cells) among those that fit, with the edge OPPOSITE the grabbed one held in place and the tile on its
 * page. When none fits it is clamped — never dropped — so a resize at the very edge shrinks to fit instead of
 * silently doing nothing.
 */
export function snapResize(
  cur: Box,
  rawW: number,
  rawH: number,
  edge: ResizeEdge,
  allowed: [number, number][],
  cols: number,
  rows: number,
): Box {
  const right = cur.x + cur.w
  const bottom = cur.y + cur.h
  const pageTop = pageOf(cur.y, rows) * rows
  // The room the tile can grow into with the opposite edge held: to the grid's left edge (west) or right edge, to
  // its page's top (north) or bottom. Of the allowed footprints that fit, the nearest to the drag wins.
  const roomW = edge === 'w' ? right : cols - cur.x
  const roomH = edge === 'n' ? bottom - pageTop : pageTop + rows - cur.y
  const fits = allowed.filter(([aw, ah]) => aw <= roomW && ah <= roomH)
  let [w, h] = nearestAllowed(fits.length ? fits : allowed, rawW, rawH)
  let x = cur.x
  let y = cur.y
  if (edge === 'w') x = clamp(right - w, 0, right - 1) // dragging the left edge keeps the right one
  if (edge === 'n') y = clamp(bottom - h, pageTop, bottom - 1) // dragging the top keeps the bottom, on its page
  // Nothing allowed fits (a tile already bigger than its room): clamp — never drop — so it stays on the grid.
  w = Math.min(w, edge === 'w' ? right - x : cols - x)
  h = Math.min(h, edge === 'n' ? bottom - y : pageTop + rows - y)
  return { x, y, w, h }
}

/**
 * One arrow-step of a resize (canon "Tile states": tap/hover a pad → its arrows → tap one): the box after
 * moving `edge` one cell out (`dir` 1, grow) or in (-1, shrink) — or null when that size isn't allowed for
 * the tile, leaves its page, or would overlap a neighbour (`others`). An edge with no non-null step shows
 * no arrows: its pad reads --s3 instead of --primary.
 */
export function resizeStep(
  cur: Box,
  edge: ResizeEdge,
  dir: 1 | -1,
  allowed: [number, number][],
  others: Box[],
  cols: number,
  rows: number,
): Box | null {
  const r = resizeBy(cur, edge, dir, allowed, others, cols, rows)
  return r && r.k === dir && r.allowed && r.free ? r.box : null
}

/**
 * The tile turned a quarter (w ↔ h — a 4×3 becomes a 3×4): kept at its top-left, or nudged left / up just enough to
 * stay inside the grid and its own page. Null when it's square, the turned footprint isn't one the tile supports,
 * it can't fit the page, or a neighbour (`others`) is in the way.
 */
export function rotateStep(
  cur: Box,
  allowed: [number, number][],
  others: Box[],
  cols: number,
  rows: number,
): Box | null {
  const w = cur.h
  const h = cur.w
  if (w === h || w > cols || h > rows || !allowed.some(([aw, ah]) => aw === w && ah === h)) return null
  const pageEnd = (pageOf(cur.y, rows) + 1) * rows
  const box = { x: Math.min(cur.x, cols - w), y: Math.min(cur.y, pageEnd - h), w, h }
  return others.some((o) => overlaps(o, box.x, box.y, w, h)) ? null : box
}

/** A dragged-edge resize candidate: the box, the cells actually moved, and whether it may be committed. */
export interface ResizeCandidate {
  box: Box
  /** Cells the edge moved after clamping (out > 0, in < 0). */
  k: number
  /** The footprint is one the tile supports. */
  allowed: boolean
  /** No neighbour is in the way. */
  free: boolean
}

/**
 * A drag-resize (phone: drag an edge pad): move `edge` `k` whole cells out (k > 0) or in (k < 0), clamped so
 * the tile stays inside the grid and its page and keeps ≥ 1 cell. Null when nothing moves. The caller shows
 * the candidate as a ghost and commits it only when `allowed && free` — a resize never pushes neighbours.
 */
export function resizeBy(
  cur: Box,
  edge: ResizeEdge,
  k: number,
  allowed: [number, number][],
  others: Box[],
  cols: number,
  rows: number,
): ResizeCandidate | null {
  const base = pageOf(cur.y, rows) * rows
  const horizontal = edge === 'e' || edge === 'w'
  const room =
    edge === 'e'
      ? cols - cur.x - cur.w
      : edge === 'w'
        ? cur.x
        : edge === 's'
          ? base + rows - cur.y - cur.h
          : cur.y - base
  const n = clamp(Math.round(k), 1 - (horizontal ? cur.w : cur.h), room)
  if (!n) return null
  let { x, y, w, h } = cur
  if (edge === 'e') w += n
  else if (edge === 'w') {
    x -= n
    w += n
  } else if (edge === 's') h += n
  else {
    y -= n
    h += n
  }
  const box = { x, y, w, h }
  return {
    box,
    k: n,
    allowed: allowed.some(([aw, ah]) => aw === w && ah === h),
    free: !others.some((o) => x < o.x + o.w && x + w > o.x && y < o.y + o.h && y + h > o.y),
  }
}
