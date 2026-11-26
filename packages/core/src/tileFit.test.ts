import { describe, expect, it } from 'vitest'
import { spanPx } from './grid'
import { MIN_SCALE, pickLayout, shapeOf } from './tileFit'

const L = [
  { id: 'icon', w0: 52, h0: 52 },
  { id: 'row', w0: 114, h0: 52 },
  { id: 'full', w0: 238, h0: 238 },
] as const

describe('shapeOf', () => {
  it('classes a box by its aspect', () => {
    expect(shapeOf(100, 100)).toBe('square')
    expect(shapeOf(114, 52)).toBe('wide') // 2×1
    expect(shapeOf(176, 52)).toBe('strip') // 3×1
    expect(shapeOf(52, 114)).toBe('tall')
    expect(shapeOf(52, 238)).toBe('column') // 1×4
  })
})

describe('pickLayout', () => {
  it('takes the richest layout of the box shape that keeps s ≥ MIN_SCALE', () => {
    expect(pickLayout(L, 238, 238)).toMatchObject({ layout: { id: 'full' }, s: 1 })
    expect(pickLayout(L, 200, 200)?.layout.id).toBe('full') // s 0.84
    expect(pickLayout(L, 180, 180)).toMatchObject({ layout: { id: 'icon' } }) // full would be 0.76
  })
  it('a 2×2 on a big cell gets the same layout as a 4×4 on the smallest cell', () => {
    expect(spanPx(2, 120)).toBe(spanPx(4, 52) + 18) // 256 vs 238
    expect(pickLayout(L, spanPx(2, 120), spanPx(2, 120))?.layout.id).toBe('full')
  })
  it('has no upper cap: the only fitting layout just grows', () => {
    expect(pickLayout(L, 308, 308)).toMatchObject({ layout: { id: 'full' } })
    expect(pickLayout([L[0]], 308, 308)?.s).toBeCloseTo(308 / 52)
  })
  it('falls back to another shape before giving up, and blocks when nothing fits', () => {
    expect(pickLayout([L[0]], 176, 52)).toMatchObject({ layout: { id: 'icon' }, s: 1 }) // square in a strip
    expect(pickLayout([L[2]], 114, 52)).toBeNull() // too small at any shape
  })
  it('with a fixed scale fits only what is no bigger than the box', () => {
    expect(pickLayout(L, 114, 52, 1)?.layout.id).toBe('row')
    expect(pickLayout(L, 114, 80, 1.5)?.layout.id).toBe('icon') // row is 171 wide at 150 %
    expect(pickLayout(L, 52, 52, 2)).toBeNull()
    expect(pickLayout(L, 52, 52, 0.5)).toMatchObject({ s: 0.5 }) // a chosen 50 % is below MIN_SCALE on purpose
    expect(MIN_SCALE).toBe(0.8)
  })
})
