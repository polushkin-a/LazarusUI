import { describe, expect, it } from 'vitest'
import type { Box } from './collision'
import { nextFlipPage, pageOf, resizeBy, resizeStep, rotateStep, snapMove, snapResize } from './layout'

describe('rotateStep', () => {
  const ANY: [number, number][] = [1, 2, 3, 4, 5, 6, 7, 8].flatMap((w) =>
    [1, 2, 3, 4, 5, 6, 7, 8].map((h) => [w, h] as [number, number]),
  )
  it('turns a 4×3 into a 3×4 at its top-left', () => {
    expect(rotateStep({ x: 0, y: 0, w: 4, h: 3 }, ANY, [], 4, 8)).toEqual({ x: 0, y: 0, w: 3, h: 4 })
  })
  it('nudges left / up to stay inside the grid and its page', () => {
    expect(rotateStep({ x: 2, y: 0, w: 2, h: 4 }, ANY, [], 4, 8)).toEqual({ x: 0, y: 0, w: 4, h: 2 })
    expect(rotateStep({ x: 0, y: 13, w: 3, h: 2 }, ANY, [], 4, 8)).toEqual({ x: 0, y: 13, w: 2, h: 3 })
    expect(rotateStep({ x: 0, y: 14, w: 3, h: 2 }, ANY, [], 4, 8)).toEqual({ x: 0, y: 13, w: 2, h: 3 })
  })
  it('refuses a square, an unsupported or oversized footprint, or a neighbour in the way', () => {
    expect(rotateStep({ x: 0, y: 0, w: 2, h: 2 }, ANY, [], 4, 8)).toBeNull()
    expect(rotateStep({ x: 0, y: 0, w: 4, h: 2 }, [[4, 2]], [], 4, 8)).toBeNull()
    expect(rotateStep({ x: 0, y: 0, w: 2, h: 5 }, ANY, [], 4, 8)).toBeNull()
    expect(rotateStep({ x: 0, y: 0, w: 4, h: 2 }, ANY, [{ x: 0, y: 2, w: 1, h: 1 }], 4, 8)).toBeNull()
  })
})

const ALLOWED: [number, number][] = [
  [1, 1],
  [2, 1],
  [2, 2],
  [4, 2],
]
// A 4-col grid, 8-row pages — the default portrait dashboard.
const COLS = 4
const ROWS = 8

describe('pageOf / nextFlipPage', () => {
  it('maps absolute rows to pages', () => {
    expect(pageOf(0, ROWS)).toBe(0)
    expect(pageOf(7, ROWS)).toBe(0)
    expect(pageOf(8, ROWS)).toBe(1)
    expect(pageOf(19, ROWS)).toBe(2)
  })

  it('clamps a flip to [0, maxPage]', () => {
    expect(nextFlipPage(0, -1, 3)).toBe(0)
    expect(nextFlipPage(1, 1, 3)).toBe(2)
    expect(nextFlipPage(3, 1, 3)).toBe(3)
  })
})

describe('snapMove', () => {
  const step = 80 // cell 64 + gap 16 — the exact px step the canvas uses
  it('snaps to the nearest cell and re-absolutises via pageBase', () => {
    const cur: Box = { x: 0, y: 8, w: 2, h: 1 }
    // Dropped ~1.4 cells right, ~2.6 down on page 1 (pageBase 8).
    expect(snapMove(cur, 1.4 * step, 2.6 * step, step, 8, COLS, ROWS)).toEqual({ x: 1, y: 8 + 3, w: 2, h: 1 })
  })
  it('clamps inside the grid so a 2-wide tile never overflows the right edge', () => {
    const cur: Box = { x: 0, y: 0, w: 2, h: 2 }
    expect(snapMove(cur, 99 * step, 99 * step, step, 0, COLS, ROWS)).toEqual({ x: 2, y: 6, w: 2, h: 2 })
  })
})

describe('snapResize', () => {
  it('grows to the nearest allowed footprint, other edges fixed (drag east)', () => {
    const cur: Box = { x: 0, y: 0, w: 1, h: 1 }
    expect(snapResize(cur, 2, 1, 'e', ALLOWED, COLS, ROWS)).toEqual({ x: 0, y: 0, w: 2, h: 1 })
  })

  it('anchors the bottom edge when dragging north', () => {
    const cur: Box = { x: 0, y: 4, w: 2, h: 1 } // bottom edge at row 5
    // Grow up to height 2: y moves to 3, bottom (row 5) stays put.
    const out = snapResize(cur, 2, 2, 'n', ALLOWED, COLS, ROWS)
    expect(out).toEqual({ x: 0, y: 3, w: 2, h: 2 })
  })

  it('anchors the right edge when dragging west', () => {
    const cur: Box = { x: 2, y: 0, w: 2, h: 1 } // occupies cols 2..3
    // Grow left to width 4: x moves to 0, right edge (col 4) stays put.
    expect(snapResize(cur, 4, 1, 'w', ALLOWED, COLS, ROWS)).toEqual({ x: 0, y: 0, w: 4, h: 2 })
  })

  it('clamps height to the page bottom instead of spilling over', () => {
    const cur: Box = { x: 0, y: 6, w: 2, h: 2 } // rows 6..7, the last two of page 0
    // A 4x2 would want h=2 but row 6 + 2 = 8 already fills the page; growing keeps it in-page.
    const out = snapResize(cur, 4, 2, 's', ALLOWED, COLS, ROWS)
    expect(out.y + out.h).toBeLessThanOrEqual(ROWS)
  })

  // Regression: on page ≥ 1 a resize must stay on its own page — the old mobile path double-counted the
  // page offset and teleported the tile a page down, and its guard dropped any height grow off page 0.
  it('keeps a resize on the tile’s own page (page 1)', () => {
    const cur: Box = { x: 0, y: 8, w: 1, h: 1 } // page 1, first cell
    const out = snapResize(cur, 2, 2, 's', ALLOWED, COLS, ROWS)
    expect(pageOf(out.y, ROWS)).toBe(1)
    expect(out.y + out.h).toBeLessThanOrEqual(16) // still within page 1 (rows 8..15)
    expect(out.h).toBeGreaterThan(1) // the grow actually took effect
  })

  it('dragging north at a page’s top keeps the tile on its page, its bottom where it was', () => {
    const cur: Box = { x: 0, y: 8, w: 2, h: 1 } // page 1's first row
    const out = snapResize(cur, 2, 2, 'n', ALLOWED, COLS, ROWS)
    expect(pageOf(out.y, ROWS)).toBe(1)
    expect(out.y + out.h).toBe(9)
  })

  it('near an edge it takes the nearest allowed footprint that fits, not a trimmed one', () => {
    const allowed: [number, number][] = [
      [2, 2],
      [4, 2],
    ]
    const cur: Box = { x: 1, y: 0, w: 2, h: 2 } // room for 3 to the left of its right edge: 4×2 can't fit
    expect(snapResize(cur, 4, 2, 'w', allowed, COLS, ROWS)).toEqual({ x: 1, y: 0, w: 2, h: 2 })
    const low: Box = { x: 0, y: 9, w: 2, h: 2 } // 1 row above it on page 1: a 2-high grow up can't fit, it stays
    expect(snapResize(low, 2, 4, 'n', allowed, COLS, ROWS)).toEqual({ x: 0, y: 9, w: 2, h: 2 })
  })

  it('when no allowed footprint fits, it is clamped to the room, never dropped', () => {
    const cur: Box = { x: 0, y: 6, w: 2, h: 2 } // the page's last two rows; only 2×4 is allowed
    expect(snapResize(cur, 2, 4, 's', [[2, 4]], COLS, ROWS)).toEqual({ x: 0, y: 6, w: 2, h: 2 })
  })

  it('dragging west at the grid’s left edge keeps the right edge where it was', () => {
    const cur: Box = { x: 1, y: 0, w: 1, h: 1 } // col 1 only; its right edge at 2
    const out = snapResize(cur, 4, 1, 'w', ALLOWED, COLS, ROWS)
    expect(out.x).toBe(0)
    expect(out.x + out.w).toBe(2)
  })
})

describe('resizeStep', () => {
  const cur: Box = { x: 1, y: 8, w: 2, h: 1 } // page 1, a 2×1
  it('steps each edge one cell out / in when the size is allowed', () => {
    expect(resizeStep(cur, 's', 1, ALLOWED, [], COLS, ROWS)).toEqual({ x: 1, y: 8, w: 2, h: 2 })
    expect(resizeStep(cur, 'n', 1, ALLOWED, [], COLS, ROWS)).toBeNull() // y 7 leaves page 1
    expect(resizeStep({ ...cur, y: 9 }, 'n', 1, ALLOWED, [], COLS, ROWS)).toEqual({ x: 1, y: 8, w: 2, h: 2 })
    expect(resizeStep(cur, 'e', -1, ALLOWED, [], COLS, ROWS)).toEqual({ x: 1, y: 8, w: 1, h: 1 })
    expect(resizeStep(cur, 'w', -1, ALLOWED, [], COLS, ROWS)).toEqual({ x: 2, y: 8, w: 1, h: 1 })
  })
  it('refuses a size the tile does not allow, the grid edge, and a neighbour', () => {
    expect(resizeStep(cur, 'e', 1, ALLOWED, [], COLS, ROWS)).toBeNull() // 3×1 not allowed
    const wide: Box = { x: 0, y: 8, w: 2, h: 2 }
    expect(resizeStep(wide, 'w', 1, [[3, 2]], [], COLS, ROWS)).toBeNull() // x -1
    expect(resizeStep(cur, 's', 1, ALLOWED, [{ x: 2, y: 9, w: 1, h: 1 }], COLS, ROWS)).toBeNull()
    expect(resizeStep({ ...cur, y: 15 }, 's', 1, ALLOWED, [], COLS, ROWS)).toBeNull() // past page bottom
  })
})

describe('resizeBy', () => {
  const cur: Box = { x: 1, y: 8, w: 1, h: 1 } // page 1, a 1×1
  it('moves an edge k cells, clamped to the grid, the page and a 1-cell minimum', () => {
    expect(resizeBy(cur, 'e', 2, ALLOWED, [], COLS, ROWS)?.box).toEqual({ x: 1, y: 8, w: 3, h: 1 })
    expect(resizeBy(cur, 'w', 5, ALLOWED, [], COLS, ROWS)).toMatchObject({ k: 1, box: { x: 0, w: 2 } })
    expect(resizeBy(cur, 'n', 3, ALLOWED, [], COLS, ROWS)).toBeNull() // row 8 is the page's top
    expect(resizeBy(cur, 's', -2, ALLOWED, [], COLS, ROWS)).toBeNull() // already 1 tall
    expect(resizeBy({ ...cur, h: 3 }, 's', -1.4, ALLOWED, [], COLS, ROWS)?.box.h).toBe(2) // rounds
    expect(resizeBy({ ...cur, y: 10, h: 2 }, 'n', -1, ALLOWED, [], COLS, ROWS)?.box).toEqual({
      x: 1,
      y: 11,
      w: 1,
      h: 1,
    })
  })
  it('reports an unsupported size and a neighbour in the way without dropping the candidate', () => {
    expect(resizeBy(cur, 'e', 2, ALLOWED, [], COLS, ROWS)).toMatchObject({ allowed: false, free: true }) // 3×1
    expect(resizeBy(cur, 'e', 1, ALLOWED, [{ x: 2, y: 8, w: 1, h: 1 }], COLS, ROWS)).toMatchObject({
      allowed: true,
      free: false,
    })
  })
})
