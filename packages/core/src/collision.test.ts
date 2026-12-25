import { describe, expect, it } from 'vitest'
import {
  type Box,
  compact,
  contentPages,
  findSlot,
  nearestAllowed,
  nearestFreeSlot,
  overlaps,
  pagesUsed,
  refitLayout,
  resolveAndFit,
  resolveCollisions,
} from './collision'
import { dropNew, previewMove, shiftsLocked } from './drop'

type Tile = Box & { key: string }
const t = (key: string, x: number, y: number, w: number, h: number): Tile => ({ key, x, y, w, h })

const noOverlap = (ws: Box[]) => ws.every((a, i) => ws.every((b, j) => i === j || !overlaps(a, b.x, b.y, b.w, b.h)))
const withinGrid = (ws: Box[], cols: number, rows: number) =>
  ws.every(
    (w) =>
      w.x >= 0 &&
      w.x + w.w <= cols &&
      w.w <= cols &&
      w.h <= rows &&
      Math.floor(w.y / rows) === Math.floor((w.y + w.h - 1) / rows),
  )

describe('previewMove (live drag preview)', () => {
  const items = [t('a', 0, 0, 2, 1), t('b', 2, 0, 2, 1), t('c', 0, 1, 1, 1)]

  it('is exactly the layout the drop commits — a single collider swaps into the old slot', () => {
    const r = previewMove(items, 'a', { x: 2, y: 0 }, 4, 4)
    expect(r.valid).toBe(true)
    expect(r.layout).toEqual(resolveAndFit({ ...items[0], x: 2, y: 0 }, { x: 0, y: 0 }, [items[1], items[2]], 4, 4))
    expect(r.layout.find((w) => w.key === 'b')).toMatchObject({ x: 0, y: 0 })
  })

  it('leaves everyone else in place on an empty target', () => {
    const r = previewMove(items, 'c', { x: 3, y: 3 }, 4, 4)
    expect(r.valid).toBe(true)
    expect(r.layout.find((w) => w.key === 'a')).toMatchObject({ x: 0, y: 0 })
    expect(r.layout.find((w) => w.key === 'c')).toMatchObject({ x: 3, y: 3 })
  })

  it('a full page pushes the neighbours on, never the dragged tile', () => {
    const full = [t('a', 0, 0, 2, 2), t('b', 2, 0, 2, 2), t('c', 0, 2, 2, 2), t('d', 2, 2, 2, 2)]
    const r = previewMove(full, 'a', { x: 1, y: 1 }, 4, 4)
    expect(r.valid).toBe(true)
    expect(r.layout.find((w) => w.key === 'a')).toMatchObject({ x: 1, y: 1 })
    expect(noOverlap(r.layout)).toBe(true)
  })

  it('an unknown key previews nothing', () => {
    expect(previewMove(items, 'zz', { x: 0, y: 0 }, 4, 4)).toEqual({ layout: items, valid: false })
  })

  it('never moves a locked tile — neither dragged nor pushed aside', () => {
    const lockedB = [items[0], { ...items[1], locked: true }, items[2]]
    expect(previewMove(lockedB, 'b', { x: 0, y: 3 }, 4, 4)).toEqual({ layout: lockedB, valid: false })
    expect(previewMove(lockedB, 'a', { x: 2, y: 0 }, 4, 4)).toEqual({ layout: lockedB, valid: false })
    // a move that leaves it alone goes through
    expect(previewMove(lockedB, 'c', { x: 3, y: 3 }, 4, 4).valid).toBe(true)
  })
})

describe('shiftsLocked', () => {
  const a = { ...t('a', 0, 0, 1, 1), locked: true }
  it('flags a locked tile that moved, resized or vanished; ignores unlocked ones', () => {
    expect(shiftsLocked([a], [a])).toBe(false)
    expect(shiftsLocked([a], [{ ...a, x: 1 }])).toBe(true)
    expect(shiftsLocked([a], [{ ...a, h: 2 }])).toBe(true)
    expect(shiftsLocked([a], [])).toBe(true)
    expect(shiftsLocked([t('b', 0, 0, 1, 1)], [])).toBe(false)
  })
})

describe('dropNew (a drop from outside, a paste)', () => {
  const b = { ...t('b', 0, 0, 1, 1), locked: true }
  it('pushes unlocked tiles aside, refuses to shift a locked one', () => {
    const out = dropNew(t('n', 0, 0, 1, 1), [t('a', 0, 0, 1, 1)], 4, 4)
    expect(out?.find((w) => w.key === 'n')).toMatchObject({ x: 0, y: 0 })
    expect(noOverlap(out ?? [])).toBe(true)
    expect(dropNew(t('n', 0, 0, 1, 1), [b], 4, 4)).toBeNull()
    expect(dropNew(t('n', 2, 2, 1, 1), [b], 4, 4)).toHaveLength(2)
  })
})

describe('refitLayout (grid resize)', () => {
  it('clamps a too-wide tile to the new column count (4x2 -> 3x2)', () => {
    const out = refitLayout([t('a', 0, 0, 4, 2)], 3, 8, 8)
    expect(out[0]).toMatchObject({ key: 'a', w: 3, h: 2, x: 0 })
  })

  it('moves a tile that would overflow the right edge, keeping all in-grid and non-overlapping', () => {
    // 4 cols: a(0..2) b(2..4). 3 cols: b at x=2,w=2 overflows -> must move.
    const out = refitLayout([t('a', 0, 0, 2, 1), t('b', 2, 0, 2, 1)], 3, 8, 8)
    expect(withinGrid(out, 3, 8)).toBe(true)
    expect(noOverlap(out)).toBe(true)
  })

  it('shrinks and re-packs a full page without dropping anything', () => {
    // four 2x1 tiles in a 4x2 page -> 3 cols: they can't all stay on one page row, must re-pack.
    const ws = [t('a', 0, 0, 2, 1), t('b', 2, 0, 2, 1), t('c', 0, 1, 2, 1), t('d', 2, 1, 2, 1)]
    const out = refitLayout(ws, 3, 8, 8)
    expect(out).toHaveLength(4)
    expect(withinGrid(out, 3, 8)).toBe(true)
    expect(noOverlap(out)).toBe(true)
  })

  it('leaves everything put when the grid grows (3 -> 4 cols)', () => {
    const ws = [t('a', 0, 0, 2, 2), t('b', 2, 0, 1, 1)]
    const out = refitLayout(ws, 4, 8, 8)
    expect(out.find((w) => w.key === 'a')).toMatchObject({ x: 0, y: 0, w: 2, h: 2 })
    expect(out.find((w) => w.key === 'b')).toMatchObject({ x: 2, y: 0, w: 1, h: 1 })
  })

  it('relocates a widget that straddles a page boundary (load-time heal, oldRows == rows)', () => {
    // y=7, h=2 at rows=8 covers rows 7-8 — row 8 is page 1, so it straddles. Re-fit must land it fully
    // inside one page (this is what heals a saved layout from an older row count on startup).
    const out = refitLayout([t('a', 0, 7, 2, 2)], 4, 8, 8)
    const w = out[0]
    expect(Math.floor(w.y / 8)).toBe(Math.floor((w.y + w.h - 1) / 8))
  })

  it('keeps a tile on its page when rows change (page 1 stays page 1)', () => {
    // rows 8 -> 6: a tile on page 1 (y=8) should land on page 1 (y in [6,12)).
    const out = refitLayout([t('a', 0, 8, 2, 2)], 4, 6, 8)
    expect(Math.floor(out[0].y / 6)).toBe(1)
  })
  it('spills a tile to the next page when its start page is already full', () => {
    // rows=2: a fills page 0 (4×2); b, also starting on page 0, has nowhere to go and spills to page 1.
    const out = refitLayout([t('a', 0, 0, 4, 2), t('b', 0, 0, 2, 1)], 4, 2, 2)
    expect(withinGrid(out, 4, 2)).toBe(true)
    expect(noOverlap(out)).toBe(true)
    expect(Math.floor((out.find((w) => w.key === 'b')?.y ?? 0) / 2)).toBe(1)
  })
})

describe('overlaps', () => {
  it('is true when rectangles share any cell, false when they only touch edges', () => {
    const a = { x: 0, y: 0, w: 2, h: 2 }
    expect(overlaps(a, 1, 1, 1, 1)).toBe(true) // inside
    expect(overlaps(a, 2, 0, 1, 1)).toBe(false) // touches right edge, no overlap
    expect(overlaps(a, 0, 2, 2, 1)).toBe(false) // touches bottom edge
  })
})

describe('findSlot', () => {
  it('returns the first free top-left cell', () => {
    expect(findSlot([{ x: 0, y: 0, w: 2, h: 1 }], 2, 1, 4, 4)).toEqual({ x: 2, y: 0 })
  })
  it('returns null when the page has no room', () => {
    expect(findSlot([{ x: 0, y: 0, w: 4, h: 4 }], 2, 2, 4, 4)).toBeNull()
  })
})

describe('nearestAllowed', () => {
  it('snaps a free size to the closest allowed footprint', () => {
    const allowed: [number, number][] = [
      [2, 2],
      [4, 2],
    ]
    expect(nearestAllowed(allowed, 3, 2)).toEqual([2, 2]) // equidistant -> first-best wins
    expect(nearestAllowed(allowed, 4, 3)).toEqual([4, 2])
  })
  it('returns the free size unchanged when no footprints are allowed', () => {
    expect(nearestAllowed([], 3, 2)).toEqual([3, 2])
  })
})

describe('nearestFreeSlot', () => {
  it('keeps a tile fully inside a page — never straddling the page boundary', () => {
    // rows=6: a 2-tall tile searched from y=5 (last row of page 0) must land at y<=4, not 5.
    const spot = nearestFreeSlot([], 2, 2, 4, 6, 0, 5, 0)
    expect(spot.y + 2).toBeLessThanOrEqual(6)
  })
  it('picks the closest free cell to the from-position', () => {
    // (0,0) taken; asking near (1,0) -> the adjacent free cell, not the far corner.
    const spot = nearestFreeSlot([{ x: 0, y: 0, w: 1, h: 1 }], 1, 1, 4, 4, 1, 0, 0)
    expect(Math.abs(spot.x - 1) + Math.abs(spot.y - 0)).toBeLessThanOrEqual(1)
  })
})

describe('compact / pagesUsed', () => {
  it('pulls a tile up into the gap above it on the same page', () => {
    // rows=4: a@y=0, b@y=2 with y=1 empty -> b lifts to y=1.
    const out = compact([t('a', 0, 0, 4, 1), t('b', 0, 2, 4, 1)], 4, 4)
    expect(out.find((w) => w.key === 'b')).toMatchObject({ y: 1 })
    expect(pagesUsed(out, 4)).toBe(1)
  })
  it('preserves page boundaries (a tile on page 1 stays on page 1)', () => {
    // rows=2: two 4×1 tiles, the second on page 1 (y=2) — it stays on page 1.
    const out = compact([t('a', 0, 0, 4, 1), t('b', 0, 2, 4, 1)], 4, 2)
    expect(out.find((w) => w.key === 'b')).toMatchObject({ y: 2 })
    expect(pagesUsed(out, 2)).toBe(2)
  })
  it('contentPages is pagesUsed but never below one (empty → one blank page)', () => {
    expect(contentPages([], 8)).toBe(1)
    expect(contentPages([t('a', 0, 0, 2, 1)], 8)).toBe(1)
    expect(contentPages([t('a', 0, 8, 2, 1)], 8)).toBe(2) // a tile on page 1 → two pages
  })
  it('clamps an oversize tile to the grid and spills to the next page when one is full', () => {
    // rows=2: a fills page 0 (4×2). A 6-wide b is clamped to 4 and, page 0 being full, spills to page 1.
    const out = compact([t('a', 0, 0, 4, 2), t('b', 0, 0, 6, 1)], 4, 2)
    expect(out.find((w) => w.key === 'b')).toMatchObject({ w: 4, y: 2 })
  })
})

describe('resolveAndFit (compact only to avoid overflow while respecting pages)', () => {
  it('keeps a manual gap when nothing would overflow', () => {
    // drop c at y=3 with a at y=0 on an 8-tall page — the gap at y=1..2 causes no spill, so it stays.
    const out = resolveAndFit(t('c', 0, 3, 2, 1), { x: 0, y: 3 }, [t('a', 0, 0, 2, 1)], 4, 8)
    expect(out.find((w) => w.key === 'c')).toMatchObject({ y: 3 })
    expect(out.find((w) => w.key === 'a')).toMatchObject({ y: 0 })
    expect(pagesUsed(out, 8)).toBe(1)
  })
  it('keeps a tile dragged to page 1 on page 1 even if page 0 has room', () => {
    // b is dragged to page 1 (y=2, rows=2) with a at y=0 on page 0. b must stay on page 1.
    const out = resolveAndFit(t('b', 0, 2, 4, 1), { x: 0, y: 0 }, [t('a', 0, 0, 4, 1)], 4, 2)
    expect(out.find((w) => w.key === 'b')).toMatchObject({ y: 2 })
    expect(pagesUsed(out, 2)).toBe(2)
  })
  it('keeps a tile already on page 1 on page 1 when something is moved on page 0 (grid resize retention)', () => {
    // p is on page 1 (y=2, rows=2). Moving a on page 0 to (0,1) must keep p on page 1.
    const out = resolveAndFit(t('a', 0, 1, 4, 1), { x: 0, y: 0 }, [t('p', 0, 2, 4, 1)], 4, 2)
    expect(out.find((w) => w.key === 'p')).toMatchObject({ y: 2 })
    expect(pagesUsed(out, 2)).toBe(2)
  })
  it('displaces two overlapped tiles but keeps the deliberate layout (stays minimal, no compaction)', () => {
    // Drop a 4-wide tile across a(0,0) and c(1,0) on an 8-tall page — both slide down, nothing overflows,
    // so the minimal-shift result stands (this walks resolveAndFit's per-tile start-page mapping).
    const out = resolveAndFit(t('b', 0, 0, 4, 1), { x: 0, y: 4 }, [t('a', 0, 0, 1, 1), t('c', 1, 0, 1, 1)], 4, 8)
    expect(pagesUsed(out, 8)).toBe(1)
    expect(noOverlap(out)).toBe(true)
  })
  it('compacts page 0 when a collision on page 0 would otherwise spill a page 0 tile to page 1', () => {
    // rows=4: a@y=0 (4×1), a gap at y=1, p@y=2 (4×1). Dropping b (4×2) at y=0 leaves room for a and p below it.
    const out = resolveAndFit(t('b', 0, 0, 4, 2), { x: 0, y: 3 }, [t('a', 0, 0, 4, 1), t('p', 0, 2, 4, 1)], 4, 4)
    expect(pagesUsed(out, 4)).toBe(1)
    expect(out.find((w) => w.key === 'b')).toMatchObject({ y: 0 })
  })
  it('brings a tile the minimal shift spilled to the next page back into a hole on its own page', () => {
    // 2×2 pages: a fills row 0, b sits at (0,1), (1,1) is free. m comes from page 1 (0,2) and drops on b: the swap
    // would send b to page 1 — but page 0 still has (1,1), so b goes there and the layout stays one page.
    const out = resolveAndFit(t('m', 0, 1, 1, 1), { x: 0, y: 2 }, [t('a', 0, 0, 2, 1), t('b', 0, 1, 1, 1)], 2, 2)
    expect(pagesUsed(out, 2)).toBe(1)
    expect(out.find((w) => w.key === 'm')).toMatchObject({ x: 0, y: 1 }) // the dropped tile stays where it was dropped
    expect(out.find((w) => w.key === 'b')).toMatchObject({ x: 1, y: 1 })
    expect(out.find((w) => w.key === 'a')).toMatchObject({ x: 0, y: 0 })
  })
})

describe('resolveCollisions', () => {
  const noOverlap = (ws: Box[]) => ws.every((a, i) => ws.every((b, j) => i === j || !overlaps(a, b.x, b.y, b.w, b.h)))

  it('swaps two same-row tiles when the dragged one fits where it came from', () => {
    // b was at (0,0); a dropped onto b; a came from (2,0). They trade places.
    const a = { x: 0, y: 0, w: 2, h: 1 } // moved
    const b = t('b', 0, 0, 2, 1)
    const out = resolveCollisions(a, { x: 2, y: 0 }, [b], 4, 8)
    expect(out[0]).toMatchObject({ key: 'b', x: 2, y: 0 })
  })

  it('moves only the hit tiles to their nearest free slot, leaving others untouched, with no overlap', () => {
    const moved = { x: 0, y: 0, w: 2, h: 2 }
    const hit = t('hit', 0, 0, 1, 1)
    const bystander = t('by', 3, 3, 1, 1)
    const out = resolveCollisions(moved, { x: 2, y: 2 }, [hit, bystander], 4, 8)
    expect(out.find((w) => w.key === 'by')).toMatchObject({ x: 3, y: 3 }) // untouched
    expect(noOverlap([moved, ...out])).toBe(true)
  })

  it('returns the tiles unchanged when nothing collides', () => {
    const others = [t('a', 2, 0, 1, 1)]
    expect(resolveCollisions({ x: 0, y: 0, w: 1, h: 1 }, { x: 0, y: 3 }, others, 4, 8)).toBe(others)
  })

  it('displaces both tiles (no swap) when the drop overlaps two of them', () => {
    const moved = { x: 0, y: 0, w: 4, h: 1 } // spans the whole top row → hits a and b
    const out = resolveCollisions(moved, { x: 0, y: 4 }, [t('a', 0, 0, 1, 1), t('b', 1, 0, 1, 1)], 4, 8)
    expect(noOverlap([moved, ...out])).toBe(true)
    expect(out.every((w) => w.y >= 1)).toBe(true) // both pushed off the occupied top row
  })

  it('displaces a single collider that cannot fit back where the dragged tile came from', () => {
    // b is 2 wide; the dragged tile came from x=3, where b (x=3,w=2) would overflow cols=4 → no swap.
    const moved = { x: 0, y: 0, w: 2, h: 1 }
    const out = resolveCollisions(moved, { x: 3, y: 0 }, [t('b', 0, 0, 2, 1)], 4, 8)
    expect(out[0].x).not.toBe(3) // did not swap into the overflowing origin
    expect(noOverlap([moved, ...out])).toBe(true)
  })
})

describe('a long run of full pages', () => {
  // 600 one-cell pages, all taken
  const full = Array.from({ length: 600 }, (_, y) => ({ x: 0, y, w: 1, h: 1 }))
  it('nearestFreeSlot goes on to the first page with room', () => {
    expect(nearestFreeSlot(full, 1, 1, 1, 1, 0, 0, 0)).toEqual({ x: 0, y: 600 })
  })
  it('compact and refitLayout overlap nothing', () => {
    const same = full.map(() => ({ x: 0, y: 0, w: 1, h: 1 }))
    const ys = (l: Box[]) => new Set(l.map((b) => b.y)).size
    expect(ys(compact(same, 1, 1))).toBe(600)
    expect(ys(refitLayout(same, 1, 1, 1))).toBe(600)
  })
  it('a tile wider than the grid is put past everything, on nobody', () => {
    expect(nearestFreeSlot([{ x: 0, y: 0, w: 1, h: 1 }], 3, 1, 2, 2, 0, 0, 0)).toEqual({ x: 0, y: 2 })
  })
})
