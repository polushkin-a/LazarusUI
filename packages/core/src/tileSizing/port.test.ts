// The rounds 12–16 port (TILE_SIZING §8): route / reject / real px in frameTile, the `relax` pass, text blocks, and
// the metric kinds over every footprint with odd data.
import { describe, expect, it } from 'vitest'
import { spanPx } from '../grid'
import { frameTile, KINDS, type Kind, kindSizes, type MetricData, minCellFor, type SliderData, type TileNode } from '.'
import { L } from './kind'
import { atScale, EF, R, T } from './nodes'
import { relax } from './relax'
import { tb } from './textBlock'

const at = <D>(k: Kind<D>, w: number, h: number, cell = 64, o: { d?: D; scale?: number } = {}) =>
  frameTile(k, spanPx(w, cell), spanPx(h, cell), { cell, ...o })
const texts = (n: TileNode[]) => n.flatMap((x) => (x.k === 't' ? [x.txt] : []))
const text = (n: TileNode) => {
  if (n.k !== 't') throw new Error('not a text')
  return n
}

describe('frameTile: route, reject, real px', () => {
  const said = (s: string) => (W: number) => [T(0, 0, W, 20, s)]
  const K: Kind<number> = {
    name: 'K',
    d: 0,
    layouts: [L('sq', 'square', 50, 50, said('layout')), L('col', 'column', 30, 60, said('layout'))],
    route: (fw) => (fw === 2 ? 'old' : fw === 3 ? 'r12' : fw === 4 ? 'big' : null),
    old: said('old'),
    real: (W, _H, _d, c) => [T(0, 0, W, 20, `real ${c.rt}`)],
    reject: (fw, fh) => fw === 1 && fh === 3,
  }
  it('the route picks the look; real px builds at s = 1 (or the fixed scale)', () => {
    expect(texts(at(K, 1, 1).nodes)).toEqual(['real null'])
    expect(texts(at(K, 2, 2).nodes)).toEqual(['old'])
    expect(texts(at(K, 3, 3).nodes)).toEqual(['layout'])
    expect(texts(at(K, 4, 4).nodes)).toEqual(['real big'])
    expect(at(K, 4, 4).s).toBe(1)
    const fixed = at(K, 1, 1, 64, { scale: 1.2 })
    expect([fixed.s, fixed.dw]).toEqual([1.2, spanPx(1, 64) / 1.2])
  })
  it('a rejected footprint is blocked at every cell and never offered', () => {
    expect(at(K, 1, 3).id).toBe('blocked')
    expect(minCellFor(K, 1, 3)).toBeNull()
    expect(kindSizes(K, 64)).not.toContainEqual([1, 3])
    expect(kindSizes(K, 64)).toContainEqual([1, 2])
  })
  it('without `old` or a layout builder, the route falls back to `real`', () => {
    const bare: Kind<number> = { ...K, old: undefined, layouts: [L('sq', 'square', 50, 50)] }
    expect(texts(at(bare, 2, 2).nodes)).toEqual(['real old'])
    expect(texts(at(bare, 3, 3).nodes)).toEqual(['real r12'])
  })
  it('real text: measured sizes stop growing with s', () => {
    expect(atScale(2, () => EF(14))).toBe(14)
    expect(atScale(2, () => EF(14), true)).toBe(7)
    expect(atScale(0.5, () => EF(14), true)).toBe(22)
  })
})

describe('relax', () => {
  const long = 'A rather long name that scrolls'
  it('a scrolling text gets two lines in the smallest plate it sits in', () => {
    const q = { ...T(10, 40, 100, 20, long, { fs: 14 }), mq: true }
    const nodes = relax(
      [R(0, 0, 200, 200, 'var(--s1)', 0), R(5, 10, 110, 80, 'var(--s2)', 8), R(0, 0, 120, 100, 'var(--s3)', 8), q],
      300,
      300,
    )
    expect(text(nodes[3]).lc).toBeGreaterThan(1)
    expect(text(nodes[3])).not.toHaveProperty('mq')
  })
  it('stays one line when something is in the way', () => {
    const q = { ...T(10, 40, 100, 20, long, { fs: 14 }), mq: true }
    const nodes = relax([q, T(10, 10, 100, 30, 'Above'), T(10, 60, 100, 30, 'Below')], 120, 100)
    expect(text(nodes[0])).toMatchObject({ lc: 1, mq: true })
  })
  it('a text on a fader top moves up off it, if there is room', () => {
    const fader = R(0, 60, 100, 100, 'var(--track)', 8, { hit: 'fader:v' })
    const lab = T(0, 50, 100, 20, 'Volume')
    relax([lab, fader], 100, 160)
    expect(lab.y + lab.h).toBeCloseTo(59)
    const tight = T(0, 2, 100, 20, 'Volume')
    relax([tight, R(0, 12, 100, 100, 'var(--track)', 8, { hit: 'fader:v' })], 100, 160)
    // No room above: it stays.
    expect(tight.y).toBe(2)
  })
})

describe('text blocks', () => {
  it('stack items, a bar too; centre or bottom in the room', () => {
    const b = tb(0, 0, 100, 100, [{ txt: 'Title', p: 0 }, { bar: 0.5 }, null, { txt: '' }], { va: 'c' })
    expect(b?.n).toBe(2)
    expect(b?.out.map((n) => n.k)).toEqual(['t', 'r', 'r'])
    expect(b?.y0).toBeGreaterThan(0)
    expect(tb(0, 0, 100, 100, [{ txt: 'A' }], { va: 'b' })?.y0).toBeGreaterThan(50)
    expect(tb(0, 0, 100, 100, [{ bar: 0.5, bh: 8, bc: 'var(--ok)' }])?.h).toBe(8)
  })
  it('too tall: the optional item goes first, then a required one loses lines, else null', () => {
    expect(
      tb(0, 0, 60, 30, [
        { txt: 'one two three four', p: 0, lcMax: 3 },
        { txt: 'extra', p: 2 },
      ])?.n,
    ).toBe(1)
    // The highest p leaves first, wherever it stands.
    const keep = (items: { txt: string; p: number }[]) => texts(tb(0, 0, 60, 40, items)?.out ?? [])
    expect(
      keep([
        { txt: 'a', p: 0 },
        { txt: 'b', p: 2 },
        { txt: 'c', p: 1 },
      ]),
    ).toEqual(['a', 'c'])
    expect(
      keep([
        { txt: 'a', p: 0 },
        { txt: 'b', p: 1 },
        { txt: 'c', p: 2 },
      ]),
    ).toEqual(['a', 'b'])
    const two = tb(0, 0, 60, 40, [
      { txt: 'one two three', p: 0, lcMax: 3 },
      { txt: 'b', p: 0 },
    ])
    expect(two?.n).toBe(2)
    expect(two?.out[0]).toMatchObject({ lc: 1 })
    expect(tb(0, 0, 60, 10, [{ txt: 'x', p: 0 }])).toBeNull()
    expect(tb(0, 0, 60, 10, [{ txt: 'x', p: 1 }])?.n).toBe(0)
    expect(
      tb(0, 0, 60, 20, [
        { txt: 'a', p: 0 },
        { txt: 'b', p: 0 },
      ]),
    ).toBeNull()
    expect(
      tb(
        0,
        0,
        60,
        18,
        [
          { txt: 'a', p: 0 },
          { txt: 'b', p: 1 },
        ],
        { all: true },
      ),
    ).toBeNull()
    expect(
      tb(
        0,
        0,
        60,
        18,
        [
          { txt: 'a', p: 1 },
          { txt: 'b', p: 0 },
        ],
        { all: false },
      )?.n,
    ).toBe(1)
  })
})

describe('sliders (rounds 13–15)', () => {
  const wlCh: SliderData = {
    name: 'Music',
    sub: 'Personal',
    g: 'music_note',
    hue: 150,
    v: 0.3,
    val: '30',
    id: 'wl.channel',
  }
  const S = KINDS.slider as Kind<SliderData>
  const DATA: SliderData[] = [
    { name: 'Media', g: 'volume_up', v: 0.64, val: '64', id: 'media.volume' },
    { name: 'Media', g: 'volume_up', v: 0.64, val: '64', id: 'media.volume', muted: true },
    { ...wlCh, src: 'data:image/png;base64,AA' },
    { ...wlCh, sub: undefined },
    { ...wlCh, hue: undefined, muted: true },
    { name: 'Stream Mix', sub: 'Mix master', g: 'podcasts', v: 0.65, val: '65', id: 'wl.mix' },
    { name: 'Stream Mix', g: 'podcasts', v: 0.65, val: '65', id: 'wl.mix', muted: true },
    { name: 'Headphones', sub: 'Wave:XLR out', g: 'headphones', v: 0.72, val: '72', id: 'wl.out', lv: [0.5, 0.6] },
    { name: 'Spotify', g: 'music_note', v: 0.64, val: '64', id: 'spotify.volume', muted: true },
    { name: 'A device', title: 'A long device name here', g: 'speaker', v: 0.1, val: '10' },
  ]
  it('every source, footprint and cell: finite nodes, a fader zone', () => {
    for (const d of DATA)
      for (const cell of [44, 52, 74, 120])
        for (let w = 1; w <= 4; w++)
          for (let h = 1; h <= 8; h++)
            for (const o of [{}, { met: true }, { iconsOut: true }]) {
              const f = frameTile(S, spanPx(w, cell), spanPx(h, cell), { cell, d, ...o })
              if (f.id === 'blocked') continue
              expect(f.nodes.every((n) => [n.x, n.y, n.w, n.h].every(Number.isFinite))).toBe(true)
              expect(f.nodes.some((n) => n.hit === 'fader:v')).toBe(true)
            }
    // Boxes off the cell grid (Adaptive size off): the in-between heights and widths.
    const box = (W: number, H: number, d: SliderData, cell = 120) => frameTile(S, W, H, { cell, d }).nodes
    expect(texts(box(60, 185, DATA[0]))).toEqual(['64']) // a short column: the value pill over the fader
    expect(texts(box(180, 70, DATA[0]))).toContain('Media') // a short row: the name over the fader
  })
  it('the route per source and footprint', () => {
    const r = (fw: number, fh: number, d: SliderData, iconsOut = false) => S.route?.(fw, fh, d, { iconsOut })
    expect(r(1, 2, wlCh)).toBe('old')
    expect([r(1, 2, DATA[0]), r(2, 1, wlCh)]).toEqual(['inside', 'inside'])
    expect([r(3, 1, DATA[0]), r(4, 1, wlCh), r(3, 1, DATA[7])]).toEqual(['valUnder', 'old', null])
    expect([r(1, 4, DATA[5]), r(1, 4, wlCh), r(2, 2, wlCh, true)]).toEqual(['old', null, 'r12'])
  })
  it('Wave Link 1×2: the pill (plate + value) over the fader; too narrow, the plate alone on top', () => {
    const pill = at(S, 1, 2, 74, { d: wlCh }).nodes
    expect(pill.find((n) => n.k === 'r' && n.bg === 'var(--hue-150-pc)')).toBeTruthy()
    expect(texts(pill)).toEqual(['30'])
    const narrow = at(S, 1, 2, 44, { d: wlCh }).nodes
    expect(narrow.some((n) => n.hit === 'tap:mute')).toBe(true)
  })
})

describe('metrics over every footprint with odd data', () => {
  const ODD: MetricData[] = [
    { label: 'Ping', val: '12', u: '', hist: [1, 3, 2] },
    { label: 'Down', val: '940', u: 'Mbit/s', f: 0.5 },
    { label: 'FPS', val: '1240', u: '' },
    {
      label: 'An extremely long metric label for the test',
      val: '123456789',
      u: 'ms',
      f: 1.4,
      c: 'var(--crit)',
      hist: [1, 4, 2, 6],
      sub: 'a long secondary reading that will not fit',
      sv: '99.9',
      warnAt: 0.5,
      warnTxt: '50',
      axis: ['10', '0'],
      avg: '5',
      mark: 0.9,
    },
    { label: 'X', val: '7', u: '°C', f: -1, hist: [3] },
  ]
  for (const id of ['value', 'bar', 'graph', 'speedo'] as const)
    it(`${id}: finite nodes everywhere`, () => {
      const k = KINDS[id] as Kind<MetricData>
      for (const d of ODD)
        for (const cell of [52, 74])
          for (let w = 1; w <= 4; w++)
            for (let h = 1; h <= 8; h++)
              for (const scale of [undefined, 0.7, 1.25]) {
                const f = at(k, w, h, cell, { d, scale })
                expect(f.nodes.every((n) => [n.x, n.y, n.w, n.h].every(Number.isFinite))).toBe(true)
              }
    })
})
