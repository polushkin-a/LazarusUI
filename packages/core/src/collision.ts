/**
 * Grid collision + placement math, shared by the touch (native) and mouse (web) grids so both resolve a drop the
 * exact same way. All coordinates are whole grid cells; a "page" is `rows` rows tall, and a tile's
 * page is `floor(y / rows)`. Pure functions — no rendering, no platform APIs.
 */

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Does box `a` overlap the rect (x, y, w, h)? */
export function overlaps(a: Box, x: number, y: number, w: number, h: number): boolean {
  return x < a.x + a.w && x + w > a.x && y < a.y + a.h && y + h > a.y
}

/** Whether a box lies fully inside one page of a `cols`×`rows` grid: whole cells, nothing past an edge. */
export function fitsGrid({ x, y, w, h }: Box, cols: number, rows: number): boolean {
  return (
    [x, y, w, h].every(Number.isInteger) &&
    x >= 0 &&
    y >= 0 &&
    w > 0 &&
    h > 0 &&
    x + w <= cols &&
    (y % rows) + h <= rows
  )
}

/** First free slot for a w×h tile within ONE page (page-local scan), or null if the page is full. */
export function findSlot(
  placed: Box[],
  w: number,
  h: number,
  cols: number,
  rows: number,
): { x: number; y: number } | null {
  for (let y = 0; y <= rows - h; y++) {
    for (let x = 0; x <= cols - w; x++) {
      if (!placed.some((p) => overlaps(p, x, y, w, h))) return { x, y }
    }
  }
  return null
}

/** Nearest allowed w×h footprint to a freely-dragged size (min Manhattan distance in cells). */
export function nearestAllowed(allowed: [number, number][], w: number, h: number): [number, number] {
  let best = allowed[0] ?? [w, h]
  let bestD = Infinity
  for (const [aw, ah] of allowed) {
    const d = Math.abs(aw - w) + Math.abs(ah - h)
    if (d < bestD) {
      bestD = d
      best = [aw, ah]
    }
  }
  return best
}

/**
 * Nearest free slot for a w×h tile that fits FULLY inside one page — `y+h` stays within the page and
 * `x+w` within `cols`, so a tall tile never spills past the grid edge. Searches `fromPage` first, then
 * later pages, and picks the cell closest (Manhattan) to (fromX, fromY) so a displaced tile moves the
 * least. `obstacles` are the cells already taken.
 */
export function nearestFreeSlot(
  obstacles: Box[],
  w: number,
  h: number,
  cols: number,
  rows: number,
  fromX: number,
  fromY: number,
  fromPage: number,
): { x: number; y: number } {
  const span = Math.min(h, rows) // a tile taller than a page can't fit; clamp so the search still returns
  const last = Math.max(fromPage, pagesUsed(obstacles, rows)) // the first page past every obstacle: empty
  for (let pg = fromPage; pg <= last; pg++) {
    const base = pg * rows
    let best: { x: number; y: number } | null = null
    let bestD = Infinity
    for (let y = base; y <= base + rows - span; y++) {
      // y+h <= base+rows -> fits fully in the page
      for (let x = 0; x <= cols - w; x++) {
        // x+w <= cols
        if (obstacles.some((o) => overlaps(o, x, y, w, h))) continue
        const d = Math.abs(x - fromX) + Math.abs(y - fromY)
        if (d < bestD) {
          bestD = d
          best = { x, y }
        }
      }
    }
    if (best) return best
  }
  // Only a tile wider than the grid gets here: the empty page is the one place it hits nobody.
  return { x: 0, y: last * rows }
}

/**
 * Whether the one tile `b` in the way can trade places with `moved`: it fits fully, on one page, where `moved` came
 * from (`oldPos`), without hitting `moved` or anyone else.
 */
export function canSwap(
  b: Box,
  moved: Box,
  oldPos: { x: number; y: number },
  others: Box[],
  cols: number,
  rows: number,
) {
  const { x: bx, y: by } = oldPos
  const fitsPage = bx >= 0 && by >= 0 && bx + b.w <= cols && by + b.h <= (Math.floor(by / rows) + 1) * rows
  return fitsPage && !overlaps(moved, bx, by, b.w, b.h) && !others.some((o) => o !== b && overlaps(o, bx, by, b.w, b.h))
}

/**
 * Resolve collisions after `moved` is dropped (it used to sit at `oldPos`):
 * - one collider that fits where `moved` came from -> SWAP (two tiles trade places), unless `swap` is false;
 * - otherwise relocate ONLY the tiles `moved` actually overlaps, each to its nearest free slot
 *   (minimal shift from where it sits), leaving every other tile untouched. Slots always fit a tile
 *   fully inside a page, so nothing overflows the grid, and the search fills the tile's current page
 *   before spilling to the next. Generic so callers keep their extra fields (key, type, …).
 * Returns all OTHER tiles with their new positions.
 */
export function resolveCollisions<T extends Box>(
  moved: Box,
  oldPos: { x: number; y: number },
  others: T[],
  cols: number,
  rows: number,
  swap = true,
): T[] {
  const hits = others.filter((o) => overlaps(o, moved.x, moved.y, moved.w, moved.h))
  if (hits.length === 0) return others

  // Swap: single collider that fits fully where `moved` came from, hitting no one else or `moved`.
  const [b] = hits
  if (swap && b && hits.length === 1 && canSwap(b, moved, oldPos, others, cols, rows)) {
    return others.map((o) => (o === b ? { ...o, x: oldPos.x, y: oldPos.y } : { ...o }))
  }

  // Minimal-displacement: move only the overlapped tiles, each to its nearest free slot avoiding
  // everyone else (incl. already-relocated tiles), so no new overlap arises and each moves the least.
  const result = others.map((o) => ({ ...o }))
  for (const o of result.filter((r) => overlaps(r, moved.x, moved.y, moved.w, moved.h))) {
    const obstacles = [moved as Box, ...result.filter((r) => r !== o)]
    const spot = nearestFreeSlot(obstacles, o.w, o.h, cols, rows, o.x, o.y, Math.floor(o.y / rows))
    o.x = spot.x
    o.y = spot.y
  }
  return result
}

/** How many pages a layout spans (0 for empty). A page is `rows` tall; a tile's last row is y+h-1. */
export function pagesUsed(boxes: Box[], rows: number): number {
  let max = 0
  for (const b of boxes) max = Math.max(max, Math.floor((b.y + b.h - 1) / rows) + 1)
  return max
}

/**
 * Pages a layout occupies for paging, never fewer than one — an empty dashboard is still a single blank
 * page. Both grids (the native pager and the web canvas) size their dot strip / flip bounds from this,
 * so it lives in core instead of a `Math.max(1, Math.ceil(maxRow / rows))` re-derived on each side.
 */
export function contentPages(boxes: Box[], rows: number): number {
  return Math.max(1, pagesUsed(boxes, rows))
}

/**
 * Gravity: re-pack every tile to the first free slot scanning pages top-down in reading order — pulling
 * tiles up into gaps on their page (or spilling to later pages if full), while preserving each tile's page
 * so tiles are never pulled to earlier pages. `fixed` boxes stay where they are and the rest pack around them.
 */
export function compact<T extends Box>(widgets: T[], cols: number, rows: number, fixed: Box[] = []): T[] {
  const placed: Box[] = [...fixed]
  const pageLocal = (page: number) =>
    placed.filter((b) => Math.floor(b.y / rows) === page).map((b) => ({ ...b, y: b.y - page * rows }))
  return [...widgets]
    .sort((a, b) => a.y - b.y || a.x - b.x)
    .map((wgt) => {
      const w = Math.min(wgt.w, cols)
      const h = Math.min(wgt.h, rows)
      const startPage = Math.max(0, Math.floor(wgt.y / rows))
      const last = Math.max(startPage, pagesUsed(placed, rows)) // empty, so there is always a slot by then
      for (let page = startPage; page <= last; page++) {
        const spot = findSlot(pageLocal(page), w, h, cols, rows)
        if (spot) {
          const y = page * rows + spot.y
          placed.push({ x: spot.x, y, w, h })
          return { ...wgt, w, h, x: spot.x, y }
        }
      }
      /* v8 ignore next -- unreachable: `last` is an empty page */
      return { ...wgt, w, h }
    })
}

/** When a drop closes the gaps it leaves: only when that saves a page (default), after every drop, or never. */
export type CompactMode = 'auto' | 'always' | 'never'

/**
 * Resolve a drop like `resolveCollisions`, but compact upward ONLY when the minimal-shift result would
 * spill onto more pages than a fully-packed layout needs. So a gap the user left on purpose stays put,
 * yet a tile never gets pushed to the next page while its original page still has room once its holes are
 * closed. Returns the whole layout (all tiles incl. `moved`). `opts.swap: false` never trades places;
 * `opts.compact` packs after every drop (`always`) or never (`never`) instead; the tiles `opts.fixed` names keep
 * their place while the rest pack around them.
 */
export function resolveAndFit<T extends Box>(
  moved: T,
  oldPos: { x: number; y: number },
  others: T[],
  cols: number,
  rows: number,
  opts: { swap?: boolean; compact?: CompactMode; fixed?: (tile: T) => boolean } = {},
): T[] {
  const { swap = true, compact: mode = 'auto', fixed = () => false } = opts
  // resolveCollisions returns `others` in order (copies), so index i is the same tile before and after.
  const resolved = resolveCollisions(moved, oldPos, others, cols, rows, swap)
  const minimal = [...resolved, moved]
  if (mode === 'never') return minimal
  // The re-pack keeps the dropped tile where it was dropped; every other tile starts from the earlier of its old and
  // new page, so one that spilled over can come back to the page it came from.
  const pinned = resolved.filter(fixed)
  const loose = resolved.flatMap((w, i) => {
    if (fixed(w)) return []
    const page = Math.floor(Math.min(w.y, (others[i] as T).y) / rows)
    return [{ ...w, y: page * rows + (w.y % rows) }]
  })
  const compacted = [...compact(loose, cols, rows, [moved, ...pinned]), ...pinned, moved]
  if (mode === 'always') return compacted
  return pagesUsed(compacted, rows) < pagesUsed(minimal, rows) ? compacted : minimal
}

/**
 * Re-fit a whole layout into a new grid shape (cols×rows per page) — used when the cell-size slider
 * changes how many columns/rows fit. Every widget is clamped to at most cols×rows (so a 4-wide tile
 * becomes 3-wide when only 3 columns fit), kept where it is if that still fits, and otherwise moved to
 * the nearest free slot on its page, spilling to the next page only when a page is full. `oldRows` maps
 * a widget's absolute `y` back to the page it was on so tiles keep their page where possible.
 *
 * Processing in reading order (top-left first) means a shrink pushes later tiles down/over, not the
 * ones already at the top. Growing the grid moves nothing — every tile still fits where it sits.
 */
export function refitLayout<T extends Box>(widgets: T[], cols: number, rows: number, oldRows: number): T[] {
  const occupied = new Map<number, Box[]>() // page -> already-placed boxes (page-local coords)
  const fitsAt = (page: number, x: number, y: number, w: number, h: number) =>
    x >= 0 &&
    y >= 0 &&
    x + w <= cols &&
    y + h <= rows &&
    !(occupied.get(page) ?? []).some((o) => overlaps(o, x, y, w, h))

  const sorted = [...widgets].sort((a, b) => a.y - b.y || a.x - b.x)
  return sorted.map((wgt) => {
    const w = Math.min(wgt.w, cols)
    const h = Math.min(wgt.h, rows)
    const startPage = Math.max(0, Math.floor(wgt.y / oldRows))
    const localY = wgt.y - startPage * oldRows
    const last = Math.max(startPage, ...occupied.keys()) + 1 // empty, so there is always a slot by then
    for (let page = startPage; page <= last; page++) {
      const cur = occupied.get(page) ?? []
      // Its current cell if that still fits; else the first free slot on this page; else the next page.
      const spot =
        page === startPage && fitsAt(page, wgt.x, localY, w, h)
          ? { x: wgt.x, y: localY }
          : findSlot(cur, w, h, cols, rows)
      if (spot) {
        cur.push({ x: spot.x, y: spot.y, w, h })
        occupied.set(page, cur)
        return { ...wgt, w, h, x: spot.x, y: page * rows + spot.y }
      }
    }
    /* v8 ignore next -- unreachable: `last` is an empty page */
    return { ...wgt, w, h, x: 0, y: startPage * rows }
  })
}
