import { describe, expect, it } from 'vitest'
import {
  CELL_MAX,
  CELL_MIN,
  DEFAULT_CELL,
  DEFAULT_FRAME,
  fitCount,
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

describe('fitCount', () => {
  it('counts whole cells (+ gaps) that fit, at least 1', () => {
    expect(fitCount(308, 64)).toBe(4) // (308+16)/(64+16) = 4.05 -> 4
    expect(fitCount(10, 64)).toBe(1) // never zero
  })
})

describe('spanPx', () => {
  it('is n cells plus n-1 gaps', () => {
    expect(spanPx(1, 64)).toBe(64)
    expect(spanPx(2, 64)).toBe(144) // 128 + 16
    expect(spanPx(4, 64)).toBe(304) // 256 + 48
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
    expect(maxCellFor(4, 8, DEFAULT_FRAME.gridW, DEFAULT_FRAME.gridH)).toBe(65)
  })
  it('clamps to CELL_MIN when the area is too small', () => {
    expect(maxCellFor(4, 8, 100, 100)).toBe(CELL_MIN)
  })
  it('clamps to CELL_MAX when the area is huge', () => {
    expect(maxCellFor(1, 1, 4000, 4000)).toBe(CELL_MAX)
  })
})
