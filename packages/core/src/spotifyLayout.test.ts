import { describe, expect, it } from 'vitest'
import { wallDots, wallLayout, wallMosaic } from './spotifyLayout'

const px = (n: number) => 74 * n + 16 * (n - 1)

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
