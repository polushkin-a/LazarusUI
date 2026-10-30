import { describe, expect, it } from 'vitest'
import { ARROW_ICON, arrowPairPos, arrowPos, EDGES, padPos, padSize, sizeLabel } from './chrome'

describe('chrome geometry', () => {
  it('centres each pad on its edge, half outside', () => {
    expect(padPos('e', 164, 74)).toEqual({ left: 154, top: 16 })
    expect(padPos('w', 164, 74)).toEqual({ left: -10, top: 16 })
    expect(padPos('s', 164, 74)).toEqual({ left: 61, top: 64 })
    expect(padPos('n', 164, 74)).toEqual({ left: 61, top: -10 })
  })
  it('a scaled pad (PC .7, 10×25) stays centred on its edge', () => {
    expect(padSize(0.7)).toEqual({ short: 10, long: 25 })
    expect(padPos('e', 164, 74, 0.7)).toEqual({ left: 156, top: 21.5 })
    expect(padPos('n', 164, 74, 0.7)).toEqual({ left: 66.5, top: -8 })
  })
  it('puts grow arrows outside and shrink arrows inside', () => {
    expect(arrowPos('e', true, 164, 74)).toEqual({ left: 166, top: 23 })
    expect(arrowPos('e', false, 164, 74)).toEqual({ left: 132, top: 23 })
    expect(arrowPos('w', true, 164, 74).left).toBe(-30)
    expect(arrowPos('w', false, 164, 74).left).toBe(4)
    expect(arrowPos('s', true, 164, 74).top).toBe(76)
    expect(arrowPos('s', false, 164, 74).top).toBe(42)
    expect(arrowPos('n', true, 164, 74).top).toBe(-30)
    expect(arrowPos('n', false, 164, 74).top).toBe(4)
  })
  it('straddles the edge with one arrow pill — half in, half out, grow half outside', () => {
    // 56 long × 28 thick: the edge line runs through its middle.
    expect(arrowPairPos('e', 164, 74)).toEqual({ left: 136, top: 23, vertical: false, outsideFirst: false })
    expect(arrowPairPos('w', 164, 74)).toEqual({ left: -28, top: 23, vertical: false, outsideFirst: true })
    expect(arrowPairPos('s', 164, 74)).toEqual({ left: 68, top: 46, vertical: true, outsideFirst: false })
    expect(arrowPairPos('n', 164, 74)).toEqual({ left: 68, top: -28, vertical: true, outsideFirst: true })
  })
  it('names a glyph per edge/direction and formats sizes', () => {
    expect(EDGES.map((e) => ARROW_ICON[e].grow)).toEqual([
      'arrow_upward',
      'arrow_forward',
      'arrow_downward',
      'arrow_back',
    ])
    expect(sizeLabel(2, 1)).toBe('2×1')
  })
})
