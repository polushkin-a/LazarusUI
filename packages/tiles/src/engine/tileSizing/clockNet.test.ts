import { describe, expect, it } from 'vitest'
import { SAMPLE_KINDS as KINDS } from '../../samples'
import { spanPx } from '@lazarus-ui/core'
import { type ClockData, frameTile, type NetData, type TileNode } from './index'

// Clock and network on the sizing engine (round 15): every shape draws; the old tiles' AM / PM and steady type stay.
const at = <D>(k: { d: D }, w: number, h: number, cell: number, d: D) =>
  frameTile(k as never, spanPx(w, cell), spanPx(h, cell), { cell, d }).nodes as TileNode[]
const texts = (n: TileNode[]) => n.flatMap((x) => (x.k === 't' ? [x.txt] : []))
const finite = (n: TileNode) => [n.x, n.y, n.w, n.h].every(Number.isFinite)
const sweep = <D>(k: { d: D }, vs: D[]) => {
  for (const d of vs)
    for (const cell of [52, 74, 96])
      for (let w = 1; w <= 4; w++) for (let h = 1; h <= 8; h++) expect(at(k, w, h, cell, d).every(finite)).toBe(true)
}

describe('clock', () => {
  const c = KINDS.clock
  it('digits, stacked on a column, AM / PM, a face with and without seconds — every shape', () => {
    sweep<ClockData>(c, [
      c.d,
      { time: '9:41', ampm: 'PM' },
      { time: '21:41', analog: { h: 21, m: 41, s: 12 }, date: 'Thursday, 4 December 2026' },
      { time: '21:41', analog: { h: 9, m: 5 } },
    ])
  })
  it('hours over minutes on a column; the date only from 100 tall, its last part when the whole is too long', () => {
    expect(texts(at(c, 1, 3, 74, c.d))[0]).toBe('21\n41')
    expect(texts(at(c, 1, 1, 74, c.d))).toEqual(['21:41'])
    expect(texts(at(c, 2, 2, 74, { time: '9:41', date: 'Thursday, 4 December 2026' }))).toEqual([
      '9:41',
      '4 December 2026',
    ])
  })
  it('AM / PM sits after the time; a one-digit hour keeps the two-digit size', () => {
    const n = at(c, 2, 1, 74, { time: '9:41', ampm: 'PM' })
    expect(texts(n)).toEqual(['9:41', ' PM'])
    const fs = (d: ClockData) => (at(c, 2, 1, 74, d)[0] as { fs: number }).fs
    expect(fs({ time: '9:41' })).toBe(fs({ time: '10:41' }))
  })
  it('the face: ticks and hands, the second hand only with seconds', () => {
    const hands = (d: ClockData) => at(c, 2, 2, 74, d).filter((x) => x.k === 'p').length
    expect(hands({ time: '', analog: { h: 3, m: 0, s: 30 } })).toBe(15)
    expect(hands({ time: '', analog: { h: 3, m: 0 } })).toBe(14)
  })
})

describe('network', () => {
  const k = KINDS.net
  it('every shape, with and without histories, a reading that had more digits', () => {
    sweep<NetData>(k, [k.d, { ...k.d, hd: undefined, hu: [0.1] }, { ...k.d, down: '—', up: '—', wide: 6 }])
  })
  it('1-wide: the unit takes the label; a strip puts the label beside the rows, or leaves it; big draws the histories', () => {
    expect(texts(at(k, 1, 2, 74, k.d))).toEqual(['MB/s', '12.4', '0.8'])
    expect(texts(at(k, 4, 1, 52, k.d))[0]).toBe('Network')
    expect(texts(at(k, 2, 1, 52, k.d))).not.toContain('Network')
    expect(at(k, 4, 4, 74, k.d).filter((x) => x.k === 'p')).toHaveLength(2)
    expect(at(k, 4, 4, 74, { ...k.d, hd: [] }).filter((x) => x.k === 'p')).toHaveLength(0)
  })
  it('the type keeps the size of the widest reading shown', () => {
    const fs = (d: NetData) => (at(k, 2, 2, 74, d).find((x) => x.k === 't' && x.txt === d.down) as { fs: number }).fs
    expect(fs({ ...k.d, down: '1', wide: 6 })).toBeLessThan(fs({ ...k.d, down: '1' }))
  })
})
