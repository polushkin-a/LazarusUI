import { describe, expect, it } from 'vitest'
import { placeBeside, placeFloating } from './place'

const view = { width: 400, height: 600 }
const anchor = { x: 100, y: 200, width: 80, height: 40 }
const layer = { width: 160, height: 120 }
const at = (...a: Parameters<typeof placeFloating>) => {
  const { x, y, side } = placeFloating(...a)
  return [x, y, side]
}

describe('placeFloating', () => {
  it('goes under the anchor, start edges in line, and tells the room there', () => {
    expect(placeFloating(anchor, layer, view)).toEqual({ x: 100, y: 246, side: 'bottom', room: 346 })
  })
  it('lines up by `align`, mirrored in a right-to-left layout', () => {
    const x = (align: 'start' | 'center' | 'end', rtl: boolean) => placeFloating(anchor, layer, view, { align, rtl }).x
    expect([x('start', false), x('center', false), x('end', false)]).toEqual([100, 60, 20])
    expect([x('start', true), x('center', true), x('end', true)]).toEqual([20, 60, 100])
  })
  it('flips when it fits only on the other side, or there is more room there', () => {
    const low = { ...anchor, y: 520 }
    expect(at(low, layer, view)).toEqual([100, 394, 'top'])
    expect(at(low, { ...layer, height: 550 }, view)).toEqual([100, 8, 'top'])
    expect(at({ ...anchor, y: 20 }, layer, view, { side: 'top' })).toEqual([100, 66, 'bottom'])
    expect(at(low, layer, view, { side: 'top', offset: 10 })).toEqual([100, 390, 'top'])
  })
  it('stays inside the viewport; what cannot fit shows its start', () => {
    expect(at({ ...anchor, x: 380 }, layer, view)[0]).toBe(232)
    expect(at({ ...anchor, x: -50 }, layer, view)[0]).toBe(8)
    expect(at(anchor, { width: 900, height: 120 }, view)[0]).toBe(8)
    expect(placeFloating({ x: 0, y: 0, width: 400, height: 600 }, layer, view).room).toBe(0)
  })
})

describe('placeBeside', () => {
  const x = (a: Partial<typeof anchor>, rtl?: boolean) => {
    const p = placeBeside({ ...anchor, ...a }, layer, view, { rtl })
    return [p.x, p.side]
  }
  it('goes where the writing goes, or to the other side when it fits only there', () => {
    expect([x({}), x({ x: 200 }), x({ x: 200 }, true), x({ x: 20 }, true)]).toEqual([
      [180, 'right'],
      [40, 'left'],
      [40, 'left'],
      [100, 'right'],
    ])
  })
  it('its first row stands level with the anchor, unless it has to move up', () => {
    const y = (top: number, height = 120) =>
      placeBeside({ ...anchor, y: top }, { width: 160, height }, view, { lift: 6 }).y
    expect([y(200), y(560), y(2), y(200, 900)]).toEqual([194, 472, 8, 8])
    expect(placeBeside(anchor, layer, view).room).toBe(584)
  })
  it('with room on neither side it stays inside the viewport, over the anchor', () => {
    expect(placeBeside({ ...anchor, x: 8, width: 380 }, layer, view).x).toBe(232)
  })
})
