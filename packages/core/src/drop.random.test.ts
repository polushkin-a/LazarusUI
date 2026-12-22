// The drop engine under random layouts, drops and rules: whatever is asked of it, the layout it hands back is sound.
// Seeded, so a failure repeats; its message names the case.
import { describe, expect, it } from 'vitest'
import { type Box, compact, fitsGrid, nearestFreeSlot, overlaps, refitLayout } from './collision'
import { type CollisionRules, type DropItem, dropNew, movePage, moveStep, previewMove } from './drop'

const random = (seed: number) => {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A random grid with a sound layout on it, a tile to move, and rules. */
function scene(seed: number) {
  const r = random(seed)
  const int = (lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1))
  const cols = int(2, 6)
  const rows = int(2, 6)
  const items: DropItem[] = []
  for (let i = int(1, 14); i > 0; i--) {
    const w = int(1, Math.min(3, cols))
    const h = int(1, Math.min(3, rows))
    const at = nearestFreeSlot(items, w, h, cols, rows, int(0, cols), int(0, rows), int(0, 2))
    items.push({ key: `t${i}`, ...at, w, h, ...(r() < 0.15 ? { locked: true } : {}) })
  }
  const rules: CollisionRules = {
    swap: r() < 0.7,
    push: r() < 0.8,
    compact: (['auto', 'always', 'never'] as const)[int(0, 2)],
    respectLocked: r() < 0.8,
  }
  const pick = items[int(0, items.length - 1)] as DropItem
  return { cols, rows, items, rules, pick, int }
}

/** What is wrong with a layout, or null: a tile off the grid, two on one cell. */
function fault(layout: Box[], cols: number, rows: number): string | null {
  for (const [i, a] of layout.entries()) {
    if (!fitsGrid(a, cols, rows)) return `off the grid: ${JSON.stringify(a)}`
    for (const b of layout.slice(i + 1))
      if (overlaps(a, b.x, b.y, b.w, b.h)) return `overlap: ${JSON.stringify([a, b])}`
  }
  return null
}
const sizes = (l: DropItem[]) => l.map((w) => `${w.key} ${w.w}x${w.h}`).sort()
const spots = (l: DropItem[]) => l.map((w) => `${w.key} ${w.x},${w.y}`).sort()

const SEEDS = Array.from({ length: 3000 }, (_, i) => i + 1)

describe('random drops', () => {
  it('a move leaves every tile, its size, the grid and the locked tiles intact', () => {
    let landed = 0
    for (const seed of SEEDS) {
      const { cols, rows, items, rules, pick, int } = scene(seed)
      // some of them past an edge
      const to = { x: int(-1, cols), y: int(-1, rows * 3) }
      const { layout, valid } = previewMove(items, pick.key, to, cols, rows, rules)
      const why = `seed ${seed}`
      expect(fault(layout, cols, rows), why).toBeNull()
      expect(sizes(layout), why).toEqual(sizes(items))
      if (rules.respectLocked)
        expect(spots(layout.filter((w) => w.locked)), why).toEqual(spots(items.filter((w) => w.locked)))
      if (!valid) continue
      landed++
      const me = layout.find((w) => w.key === pick.key) as DropItem
      expect(Math.floor(me.y / rows), why).toBe(Math.floor(to.y / rows))
      if (rules.compact === 'never') expect([me.x, me.y], why).toEqual([to.x, to.y])
    }
    expect(landed).toBeGreaterThan(SEEDS.length / 4) // the cases do exercise real drops
  })

  it('a resize and a new tile leave a sound layout too', () => {
    for (const seed of SEEDS) {
      const { cols, rows, items, rules, pick, int } = scene(seed)
      const size = { w: int(1, cols), h: int(1, rows) }
      const why = `seed ${seed}`
      const resized = previewMove(items, pick.key, { ...pick, ...size }, cols, rows, rules)
      expect(fault(resized.layout, cols, rows), why).toBeNull()
      const added = dropNew({ key: 'new', x: int(0, cols - 1), y: int(0, rows * 2), ...size }, items, cols, rows, rules)
      if (!added) continue
      expect(fault(added, cols, rows), why).toBeNull()
      expect(added.length, why).toBe(items.length + 1)
    }
  })

  it('moveStep and movePage only offer places that take the tile', () => {
    for (const seed of SEEDS) {
      const { cols, rows, items, rules, pick } = scene(seed)
      const page = Math.floor(pick.y / rows)
      const offers = [
        ...(['left', 'right', 'up', 'down'] as const).map((d) => ({
          box: moveStep(items, pick.key, d, cols, rows, rules),
          page,
        })),
        ...([1, -1] as const).map((d) => ({ box: movePage(items, pick.key, d, cols, rows, rules), page: page + d })),
      ]
      for (const o of offers) {
        if (!o.box) continue
        expect(Math.floor(o.box.y / rows), `seed ${seed}`).toBe(o.page)
        expect(previewMove(items, pick.key, o.box, cols, rows, rules).valid, `seed ${seed}`).toBe(true)
      }
    }
  })

  it('compact and refitLayout lose nothing and overlap nothing, on any other grid the tiles fit', () => {
    for (const seed of SEEDS) {
      const { cols, rows, items, int } = scene(seed)
      const packed = compact(items, cols, rows)
      expect(fault(packed, cols, rows), `seed ${seed}`).toBeNull()
      const [c, r] = [int(3, 7), int(3, 7)]
      const refit = refitLayout(items, c, r, rows)
      expect(fault(refit, c, r), `seed ${seed}`).toBeNull()
      expect(sizes(refit), `seed ${seed}`).toEqual(sizes(items))
    }
  })
})
