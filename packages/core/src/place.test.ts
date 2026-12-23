import { describe, expect, it } from 'vitest'
import { placeFloating } from './place'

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
