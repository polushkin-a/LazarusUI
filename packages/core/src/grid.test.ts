import { describe, expect, it } from 'vitest'
import {
  CELL_MAX,
  CELL_MIN,
  clampCellSize,
  DEFAULT_CELL,
  DEFAULT_FRAME,
  fitCount,
  GRID_PAD,
  gapFor,
  radiusFor,
  gridDims,
  maxCellFor,
  rotateFrame,
  spanPx,
} from './grid'

describe('rotateFrame', () => {
  it('turns the default portrait frame 90° into a landscape 8×4 grid', () => {
    const land = rotateFrame(DEFAULT_FRAME)
    expect(land).toMatchObject({ screenW: DEFAULT_FRAME.screenH, gridW: DEFAULT_FRAME.gridH })
    expect(gridDims(land, DEFAULT_CELL)).toEqual({ cols: 8, rows: 4 })
  })
})

describe('cell range (TILE_SIZING §1)', () => {
  const across = DEFAULT_FRAME.gridW - 2 * GRID_PAD // 308 on the base phone
  it('fits 5 tiles across the base phone at the smallest cell and 1 at the largest', () => {
    expect(fitCount(across, CELL_MIN)).toBe(5)
    expect(fitCount(across, CELL_MAX)).toBe(1)
    expect(spanPx(1, CELL_MAX)).toBe(across)
  })
  it('the gap follows the cell within 10–16, the radius is 30 % up to 32', () => {
    expect([gapFor(CELL_MIN), gapFor(64), gapFor(74), gapFor(CELL_MAX)]).toEqual([10, 13, 15, 16])
    expect([radiusFor(CELL_MIN), radiusFor(74), radiusFor(107), radiusFor(CELL_MAX)]).toEqual([16, 22, 32, 32])
  })
  it('clamps values saved under the old 40–120 range', () => {
    expect([clampCellSize(40), clampCellSize(64.4), clampCellSize(999)]).toEqual([CELL_MIN, 64, CELL_MAX])
  })
})

describe('fitCount', () => {
  it('counts whole cells (+ gaps) that fit, at least 1', () => {
    expect(fitCount(308, 64)).toBe(4) // (308+13)/(64+13) = 4.17 -> 4
    expect(fitCount(10, 64)).toBe(1) // never zero
  })
})

describe('spanPx', () => {
  it('is n cells plus n-1 gaps, the gap taken from the cell', () => {
    expect(spanPx(1, 64)).toBe(64)
    expect(spanPx(2, 64)).toBe(141) // 128 + 13
    expect(spanPx(4, 80)).toBe(368) // 320 + 48
    expect(spanPx(2, 64, 16)).toBe(144)
  })
})

describe('gridDims', () => {
  it('the default frame at the default cell is exactly 4x8 (the documented starter)', () => {
    expect(gridDims(DEFAULT_FRAME, DEFAULT_CELL)).toEqual({ cols: 4, rows: 8 })
  })
  it('a bigger cell yields fewer columns/rows', () => {
    const d = gridDims(DEFAULT_FRAME, 100)
    expect(d.cols).toBeLessThan(4)
  })
})

describe('maxCellFor', () => {
  it('is the largest integer cell that fills a shape, within the slider range', () => {
    expect(maxCellFor(4, 8, DEFAULT_FRAME.gridW, DEFAULT_FRAME.gridH)).toBe(67) // 4·67 + 3·13 = 307 ≤ 308
    expect(maxCellFor(4, 8, DEFAULT_FRAME.gridW, DEFAULT_FRAME.gridH, 16)).toBe(65)
  })
  it('clamps to CELL_MIN when the area is too small', () => {
    expect(maxCellFor(4, 8, 100, 100)).toBe(CELL_MIN)
  })
  it('clamps to CELL_MAX when the area is huge', () => {
    expect(maxCellFor(1, 1, 4000, 4000)).toBe(CELL_MAX)
  })
})
