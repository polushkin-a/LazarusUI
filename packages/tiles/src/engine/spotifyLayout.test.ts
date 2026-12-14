import { describe, expect, it } from 'vitest'
import { coverWall, wallDots, wallLayout, wallMosaic } from './spotifyLayout'

const px = (n: number) => 74 * n + 16 * (n - 1)
const CAPSULE = 1.5 // Steam library capsule 600×900
const HEADER = 215 / 460 // Steam store header

describe('coverWall (Steam covers keep their shape)', () => {
  const at = (w: number, h: number, ar: number, n = 14) => coverWall(w, h, px(w), px(h), n, ar)
  it('portrait capsules: the grid that fills best, covers kept 2:3', () => {
    const grids = [
      [4, 4, '3x2'],
      [4, 8, '3x4'],
      [8, 4, '6x2'],
      [4, 2, '4x1'],
      [2, 2, '2x1'],
    ] as const
    for (const [w, h, g] of grids) {
      const L = at(w, h, CAPSULE)
      expect(`${L.cols}x${L.rows}`, `${w}×${h}`).toBe(g)
      expect(Math.abs(L.h / L.c - CAPSULE)).toBeLessThan(0.02)
      expect(L.labH).toBe(0)
      const right = px(w) - L.gx - (L.cols * L.c + (L.cols - 1) * L.gap)
      expect(Math.abs(L.gx - right)).toBeLessThanOrEqual(1)
    }
  })
  it('wide headers: no single giant banner — the long side is softly capped', () => {
    expect(`${at(4, 2, HEADER).cols}x${at(4, 2, HEADER).rows}`).toBe('2x2')
    expect(Math.max(at(4, 4, HEADER).c, at(4, 4, HEADER).h)).toBeLessThanOrEqual(180)
  })
  it('1×1 is one full-bleed cover; a thin tile pages with a counter and takes covers under 48 px', () => {
    const one = at(1, 1, CAPSULE)
    expect([one.c, one.h, one.pages]).toEqual([74, 74, 14])
    const thin = at(4, 1, CAPSULE)
    expect([thin.counter, thin.dots]).toEqual([true, false])
    expect(thin.c).toBeLessThan(48)
    expect(at(4, 4, CAPSULE, 3)).toMatchObject({ pages: 1, dots: false })
    expect(at(4, 4, CAPSULE).dots).toBe(true)
  })
  it('a tile too small for any cover still answers; a 120 px cover gets the big radius', () => {
    expect(coverWall(2, 2, 20, 20, 3, CAPSULE).cols).toBe(1)
    expect(coverWall(4, 4, 140, 220, 1, CAPSULE).cr).toBe(16)
  })
  it('mosaic: a tile too small for 54 px units still packs; dots only when there is a second page', () => {
    expect(wallMosaic(100, 100, ['a', 'b']).u).toBeLessThan(54)
    for (let n = 1; n <= 40; n++) {
      const M = wallMosaic(
        px(4),
        px(4),
        Array.from({ length: n }, (_, i) => `p${i}`),
      )
      expect(M.dots).toBe(M.pages.length > 1)
    }
  })
  it('mosaic units take the cover shape; every placed cover stays inside the tile', () => {
    const ids = Array.from({ length: 14 }, (_, i) => `g${i}`)
    for (const [ar, w, h] of [
      [CAPSULE, 4, 4],
      [CAPSULE, 4, 8],
      [HEADER, 4, 4],
    ] as const) {
      const M = wallMosaic(px(w), px(h), ids, ar)
      expect(M.uh).toBe(Math.round(M.u * ar))
      for (const m of M.pages.flat()) {
        expect(M.gx + m.c * (M.u + M.gap) + m.cc).toBeLessThanOrEqual(px(w))
        expect(M.gy + m.r * (M.uh + M.gap) + m.ch).toBeLessThanOrEqual(px(h))
      }
    }
  })
})

describe('wallLayout', () => {
  it('centres the grid: equal margins left / right', () => {
    for (const [w, h] of [
      [2, 2],
      [4, 2],
      [3, 3],
      [4, 4],
      [4, 8],
    ]) {
      const L = wallLayout(w, h, px(w), px(h), 38)
      const right = px(w) - L.gx - (L.cols * L.c + (L.cols - 1) * L.gap)
      expect(Math.abs(L.gx - right)).toBeLessThanOrEqual(1)
    }
  })
  it('spans 2×2 cells from 4×4; room for a 120 px cover buys names under the covers', () => {
    const L = wallLayout(4, 4, px(4), px(4), 38)
    expect([L.cols, L.rows, L.gap]).toEqual([2, 2, 12])
    expect(L.labH).toBe(28) // the cover gives its name the 28 px back (344 → 119 px)
    expect(wallLayout(2, 2, px(2), px(2), 38).labH).toBe(0)
    expect(L.dots).toBe(true)
  })
  it('1-cell-thick tiles page with a counter, 1×1 is one full-bleed cover', () => {
    const thin = wallLayout(4, 1, px(4), px(1), 38)
    expect([thin.counter, thin.dots]).toEqual([true, false])
    const one = wallLayout(1, 1, 74, 74, 38)
    expect([one.c, one.pages, one.counter]).toEqual([74, 38, true])
  })
  it('one page → no dots, no counter', () => {
    const L = wallLayout(4, 2, px(4), px(2), 3)
    expect([L.pages, L.dots, L.counter]).toEqual([1, false, false])
  })
})

describe('wallMosaic', () => {
  const ids = Array.from({ length: 38 }, (_, i) => `spotify:playlist:${i}`)
  it('places every playlist once, never overlapping, inside its page', () => {
    for (const [w, h] of [
      [2, 2],
      [4, 2],
      [3, 3],
      [4, 4],
      [4, 8],
    ]) {
      const m = wallMosaic(px(w), px(h), ids)
      expect(m.pages.flat().map((c) => c.i)).toEqual(ids.map((_, i) => i))
      for (const pg of m.pages) {
        const occ = new Set<string>()
        for (const c of pg)
          for (let a = 0; a < c.k; a++)
            for (let b = 0; b < c.k; b++) {
              const key = `${c.r + a}:${c.c + b}`
              expect(occ.has(key)).toBe(false)
              occ.add(key)
              expect(c.r + a).toBeLessThan(m.UR)
              expect(c.c + b).toBeLessThan(m.UC)
            }
      }
    }
  })
  it('opens the wall with its biggest cover; sizes are fixed by id', () => {
    const m = wallMosaic(px(4), px(4), ids)
    // Later pages open with whichever playlist overflowed, at its own size (canon).
    expect(m.pages[0][0].k).toBe(Math.max(...m.pages.flat().map((c) => c.k)))
    const again = wallMosaic(px(4), px(4), ids)
    expect(again.pages).toEqual(m.pages)
  })
})

describe('wallDots', () => {
  it('windows 7 round the current page, shrinking the outer dots', () => {
    const d = wallDots(12, 6)
    expect(d.map((x) => x.i)).toEqual([3, 4, 5, 6, 7, 8, 9])
    expect(d.filter((x) => x.edge).map((x) => x.i)).toEqual([3, 9])
    expect(wallDots(3, 0).map((x) => x.edge)).toEqual([false, false, false])
  })
})
