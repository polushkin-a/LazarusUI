import { describe, expect, it } from 'vitest'
import { MIN_SCALE, shapeOf } from './tileFit'

describe('shapeOf', () => {
  it('classes a box by its aspect, the canon thresholds inclusive on the square side', () => {
    expect(shapeOf(100, 100)).toBe('square')
    expect(shapeOf(140, 100)).toBe('square') // exactly 1.4
    expect(shapeOf(114, 52)).toBe('wide') // 2×1
    expect(shapeOf(275, 100)).toBe('wide') // exactly 2.75
    expect(shapeOf(176, 52)).toBe('strip') // 3×1
    expect(shapeOf(100, 140)).toBe('square')
    expect(shapeOf(52, 114)).toBe('tall')
    expect(shapeOf(100, 275)).toBe('tall')
    expect(shapeOf(52, 238)).toBe('column') // 1×4
    expect(MIN_SCALE).toBe(0.8)
  })
})
