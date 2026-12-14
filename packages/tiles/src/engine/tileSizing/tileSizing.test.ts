import { TILE_TEXT } from '../text'
import { describe, expect, it } from 'vitest'
import { SAMPLE_KINDS as KINDS } from '../../samples'
import { gapFor, spanPx } from '@lazarus-ui/core'
import { MIN_SCALE, shapeOf } from '../tileFit'
import {
  deviceSlider,
  faderAt,
  fitLab,
  fitName,
  frameTile,
  type Kind,
  kindSizes,
  minCellFor,
  shortName,
  type TileNode,
} from '.'
import { fader, fm } from './fader'
import { atScale, EF, fitT, minT, nLines, TZ, tw } from './nodes'

const box = (w: number, h: number, cell: number) => [spanPx(w, cell), spanPx(h, cell)] as const
const real = <D>(
  k: Kind<D>,
  w: number,
  h: number,
  cell: number,
  o: { d?: D; scale?: number; edit?: boolean; met?: boolean; need?: string } = {},
) => frameTile(k, ...box(w, h, cell), { cell, ...o })
const texts = (n: TileNode[]) => n.flatMap((x) => (x.k === 't' ? [x.txt] : []))
const hits = (n: TileNode[]) => n.flatMap((x) => (x.hit ? [x.hit] : []))
const icons = (n: TileNode[]) => n.flatMap((x) => (x.k === 'i' ? [x.g] : []))
const finite = (n: TileNode) => [n.x, n.y, n.w, n.h].every(Number.isFinite)

describe('every layout of every kind', () => {
  for (const [id, k] of Object.entries(KINDS) as [string, Kind<unknown>][])
    it(`${id}: builds at its design box with finite nodes of its shape`, () => {
      for (const l of k.layouts) {
        const f = frameTile(k, l.W0, l.H0, { cell: 52, layout: l, scale: 1 })
        expect(shapeOf(l.W0, l.H0)).toBe(l.shape)
        expect(f.nodes.length).toBeGreaterThan(0)
        expect(f.nodes.every(finite)).toBe(true)
      }
    })

  it('in a real box: a layout at s ≥ 0.8 (less only when capped or stretching), filling it — or blocked', () => {
    for (const k of Object.values(KINDS) as Kind<unknown>[])
      for (const cell of [52, 74, 128, 308])
        for (let w = 1; w <= 4; w++)
          for (let h = 1; h <= 8; h++) {
            const [W, H] = box(w, h, cell)
            const f = frameTile(k, W, H, { cell })
            if (f.id === 'blocked') continue
            expect(f.s).toBeGreaterThanOrEqual(Math.min(MIN_SCALE, 1))
            expect(f.dw * f.s).toBeCloseTo(W)
            expect(f.dh * f.s).toBeCloseTo(H)
          }
  })
})

describe('picking (canon examples)', () => {
  it('takes the richest layout of the shape that keeps s ≥ 0.8', () => {
    expect(real(KINDS.slider, 2, 2, 52).id).toBe('square')
    expect(real(KINDS.slider, 3, 3, 52).id).toBe('square-l')
    expect(real(KINDS.mixer, 4, 4, 52).id).toBe('cols-names')
    expect(real(KINDS.value, 1, 1, 52).id).toBe('compact')
    expect(real(KINDS.value, 2, 2, 52).id).toBe('full')
    expect(real(KINDS.mic, 2, 4, 52).id).toBe('full')
  })
  it('a shape with no layout borrows the nearest (column → tall → square, strip → wide → square)', () => {
    const f = real(KINDS.graph, 1, 4, 96)
    expect([f.id, f.shape]).toEqual(['tall', 'tall'])
    expect(real(KINDS.graph, 3, 1, 96).id).toBe('wide')
    expect(real(KINDS.graph, 1, 4, 52).id).toBe('blocked')
  })
  it('strips build at s ≤ 1: the extra length goes to the fader', () => {
    const f = real(KINDS.slider, 4, 1, 74)
    expect(f.id).toBe('strip-name')
    expect(f.s).toBe(1)
  })
  it('collections stretch with the cell: s = min(fit, max(1, cell / 74))', () => {
    expect(real(KINDS.scenes, 4, 4, 52).s).toBe(1)
    expect(real(KINDS.scenes, 2, 2, 148).s).toBe(2)
  })
  it('has no upper limit and keeps the tile radius in design units', () => {
    const f = real(KINDS.action, 1, 1, 308)
    expect(f.id).toBe('full')
    expect(f.s).toBeCloseTo(308 / 114)
    expect(f.radius).toBe(32)
  })
  it('a fixed scale replaces s', () => {
    expect(real(KINDS.slider, 2, 2, 74, { scale: 1.2 })).toMatchObject({ id: 'square', s: 1.2 })
    expect(real(KINDS.slider, 2, 2, 52, { scale: 0.5 })).toMatchObject({ id: 'square-l', s: 0.5 })
    expect(real(KINDS.value, 1, 1, 52, { scale: 2 }).id).toBe('blocked')
  })
})

describe('real-size floors', () => {
  it('touch 40, fader 28, type 11 in real px whatever the scale', () => {
    expect(atScale(0.8, () => [TZ(), minT(), EF(10)])).toEqual([50, 35, 13.75])
    expect(atScale(2, () => [TZ(), minT(), EF(10)])).toEqual([40, 24, 10])
    expect(TZ()).toBe(40) // restored after the build
  })
  it('text fitting: lines between words, the largest size that fits, else null', () => {
    expect(nLines('Gaming Headset', 200, 14)).toBe(1)
    expect(nLines('Gaming Headset', 70, 14)).toBe(2)
    expect(nLines('Extraordinary', 20, 14)).toBe(99)
    expect(fitT('Hollow Reach', 200, 20, 16)).toEqual({ fs: 16, lc: 1 })
    expect(fitT('Hollow Reach', 60, 40, 14, 2)).toEqual({ fs: 14, lc: 2 })
    expect(fitT('Hollow Reach', 10, 40)).toBeNull()
    expect(tw('WM', 10)).toBeCloseTo(22)
    expect(tw('il', 10, true)).toBeCloseTo(12)
  })
})

describe('the blocked tile', () => {
  const B = { name: 'Weather', d: null, layouts: [] }
  const real2 = (k: Kind<null>, w: number, h: number, cell: number, o: { need?: string; edit?: boolean } = {}) =>
    real(k, w, h, cell, { need: '2×2', ...o })
  it('says so: the glyph when narrow, a line when short, a message and how to fix it', () => {
    expect(real2(B, 1, 1, 52).nodes.map((n) => n.k)).toEqual(['i'])
    expect(texts(real2(B, 2, 1, 52).nodes)).toEqual(['Needs 2×2'])
    expect(texts(real2(B, 2, 1, 52, { need: 'a really, truly, much bigger tile' }).nodes)).toEqual(['Too small'])
    expect(texts(real2(B, 2, 2, 52).nodes)).toEqual(['Weather needs 2×2', 'Tap to fix'])
    const long = { ...B, name: 'Weather in the city for the week' }
    expect(texts(real2(long, 2, 2, 52).nodes)[0]).toBe('Needs 2×2')
    expect(texts(real2(long, 2, 1, 52).nodes)).toEqual(['Needs 2×2'])
    expect(texts(real2(B, 4, 2, 52).nodes)).toEqual(['Weather needs 2×2', 'Tap to see how to fix it'])
    expect(texts(real(B, 4, 2, 52).nodes)[0]).toBe('Weather needs more room') // nothing ever fits
    expect(texts(frameTile(B, 114, 114, { cell: 52, need: 'a much, much, much bigger tile' }).nodes)[0]).toBe(
      'Too small',
    )
  })
  it('offers the two fixes in Edit Mode', () => {
    expect(hits(real2(B, 2, 2, 52, { edit: true }).nodes)).toEqual(['tap:bigger-tile', 'tap:bigger-cells'])
    expect(real2(B, 2, 1, 52, { edit: true }).nodes.find((n) => n.k === 't')).toMatchObject({ c: 'var(--on)' })
  })
  it('knows its fixes: the nearest size that fits, the least cell for its own size, the Edit Mode variant', () => {
    const f = real(KINDS.graph, 1, 2, 52)
    expect(f.id).toBe('blocked')
    expect(f.need).toEqual([2, 2])
    expect(f.minCell).toBeGreaterThan(52)
    expect(real(KINDS.graph, 1, 2, f.minCell as number).id).not.toBe('blocked')
    expect(hits(f.editNodes ?? [])).toEqual(['tap:bigger-tile']) // narrow: the whole tile
    expect(hits(real(KINDS.graph, 3, 1, 52).editNodes ?? [])).toEqual(['tap:bigger-tile']) // short: the same
    expect(hits(real(KINDS.lyrics, 2, 2, 52, { scale: 2 }).editNodes ?? [])).toEqual([
      'tap:bigger-tile',
      'tap:bigger-cells',
    ])
    expect(texts(f.nodes)).not.toContain('Bigger tile')
    const none = real(B, 2, 2, 52)
    expect([none.need, none.minCell]).toEqual([undefined, undefined])
  })
})

describe('the canon fader', () => {
  const nodes = (v: number, d = {}) => real(KINDS.slider, 1, 3, 52, { d: { ...KINDS.slider.d, v, ...d } }).nodes
  const plates = (n: TileNode[]) => n.flatMap((x) => (x.k === 'r' && x.bg !== 'transparent' ? [x.bg] : []))
  it('fill --primary, rest --track, the --fader-hd handle; --crit at 0; greyed when muted', () => {
    expect(plates(nodes(0.5))).toContain('var(--primary)')
    expect(plates(nodes(0.5))).toContain('var(--track)')
    expect(plates(nodes(0.5))).toContain('var(--fader-hd)')
    expect(plates(nodes(0))).toContain('var(--crit)')
    const m = plates(nodes(0.5, { muted: true }))
    expect(m).toContain('var(--s3)')
    expect(m).toContain('var(--on-var)')
    expect(icons(nodes(0.5, { muted: true }))).toEqual(['volume_off'])
  })
  it('a 0–200 scale: --warn past 150 %, the 100 % detent', () => {
    const hot = nodes(0.8, { s200: true })
    expect(plates(hot)).toContain('var(--warn)')
    expect(hot.some((n) => n.k === 'r' && n.h === 3)).toBe(true)
  })
  it('icon on the fill side, value on the track side, both clear of the handle', () => {
    // The icon on its chip: the container colour on the fill, the surface on the rest.
    const lo = nodes(0.05).filter((n) => n.k === 'i' || n.k === 't')
    expect(lo.map((n) => n.c)).toEqual(['var(--on)', 'var(--on)'])
    expect(plates(nodes(0.05))).toContain('var(--s1)')
    const hi = nodes(0.95).filter((n) => n.k === 'i' || n.k === 't')
    expect(hi.map((n) => n.c)).toEqual(['var(--on-pc)', 'var(--on-primary)'])
    expect(plates(nodes(0.95))).toContain('var(--pc)')
    // As far from the end as from the sides.
    const chip = nodes(0.95).find((n) => n.k === 'r' && n.bg === 'var(--pc)')
    expect(chip && chip.x - 5).toBeCloseTo(chip ? 176 - 5 - (chip.y + chip.h) : 0)
    // A reading too wide for the column is left out, the icon stays.
    expect(nodes(0.5, { val: '1234567' }).filter((n) => n.k === 't')).toEqual([])
  })
  it('zones: the fader, and the icon as the mute button on top of it', () => {
    expect(hits(real(KINDS.slider, 1, 3, 52).nodes)).toEqual(['fader:v', 'tap:mute'])
    expect(hits(real(KINDS.slider, 4, 1, 52).nodes)).toEqual(['fader:v', 'tap:mute'])
    // Room for one: the icon (the mute button) at rest, the value while dragging.
    expect(hits(real(KINDS.slider, 2, 1, 52).nodes)).toEqual(['fader:v', 'tap:mute'])
    const drag = real(KINDS.slider, 2, 1, 52, { d: { ...KINDS.slider.d, drag: true } }).nodes
    expect(hits(drag)).toEqual(['fader:v'])
    expect(texts(drag)).toEqual(['64'])
    expect(drag.some((n) => n.k === 'r' && n.bg === 'var(--fader-hd)' && n.w === 4)).toBe(true)
    expect(hits(real(KINDS.slider, 2, 2, 52).nodes)).toEqual(['tap:mute', 'fader:v'])
    // No room for the icon (a short flat fader): no mute zone.
    const tiny = frameTile(KINDS.slider, 40, 46, { cell: 52, layout: KINDS.slider.layouts[5], scale: 1 })
    expect(hits(tiny.nodes)).toEqual(['fader:v'])
  })
  it('round 14: the outer radius .34 of the thickness, the inner .16 (3–8)', () => {
    const fill = nodes(0.5).find((n) => n.k === 'r' && n.bg === 'var(--primary)')
    expect(fill && fill.k === 'r' && fill.rad).toEqual([6, 6, 12, 12])
    const thin = fader(0, 0, 100, 16, 0.5, { dir: 'h', hit: 'v' })
    expect(thin.some((n) => n.k === 'r' && n.w === 2)).toBe(false) // no ticks under 20
    expect(thin[0]).toMatchObject({ rad: [5, 3, 3, 5] })
  })
  it('icons outside: a round mute button before the fader when the fader keeps its length', () => {
    const out = (w: number, h: number, cell = 52) => real(KINDS.slider, w, h, cell, { iconsOut: true } as never).nodes
    const up = out(1, 4)
    expect(hits(up)).toEqual(['tap:mute', 'fader:v'])
    expect(up.find((n) => n.k === 'r' && n.bg === 'var(--s2)')).toMatchObject({ y: 5 })
    const strip = frameTile(KINDS.slider, 244, 52, {
      cell: 52,
      layout: KINDS.slider.layouts[8],
      scale: 1,
      iconsOut: true,
    })
    expect(hits(strip.nodes)).toEqual(['tap:mute', 'fader:v'])
    expect(hits(out(1, 2))).toEqual(['fader:v', 'tap:mute']) // too short: the icon stays inside
    const muted = real(KINDS.slider, 1, 4, 52, { d: { ...KINDS.slider.d, muted: true }, iconsOut: true } as never)
    expect(muted.nodes.some((n) => n.k === 'r' && n.bg === 'var(--crit)')).toBe(true)
    const mix = real(KINDS.mixer, 4, 4, 52, { iconsOut: true } as never).nodes
    expect(hits(mix).filter((h) => h.startsWith('tap:mute')).length).toBe(5)
    expect(hits(real(KINDS.mixer, 4, 1, 52, { iconsOut: true } as never).nodes)[0]).toBe('tap:mute.0')
  })
  it('level meters beside the fader: two bars, one (the louder) when tight, toned by level', () => {
    const d = KINDS.slider.d
    const lv = (v: [number, number], w: number, o: { dir?: 'h'; muted?: boolean } = {}) =>
      fm(
        0,
        0,
        o.dir ? 200 : w,
        o.dir ? w : 200,
        0.5,
        { ...d, lv: v, muted: o.muted },
        { met: true, hit: 'v', dir: o.dir },
      ).nodes.filter((n) => n.k === 'r' && (o.dir ? n.h : n.w) === 5)
    expect(lv([0.5, 0.75], 60)).toHaveLength(4)
    expect(lv([0.5, 0.95], 40).map((n) => (n.k === 'r' ? n.bg : ''))).toEqual(['var(--track)', 'var(--crit)'])
    expect(lv([0, 0], 60)).toHaveLength(2)
    expect(lv([0.6, 0.6], 60, { dir: 'h' })).toHaveLength(4)
    expect(lv([0, 0], 60, { dir: 'h' })).toHaveLength(2)
    expect(lv([0.6, 0.6], 60, { muted: true }).some((n) => n.op === 0.35)).toBe(true)
    // In a tile: a tall tile's upright fader (40 thick) has room for one.
    const col = real(KINDS.slider, 2, 4, 52, { d: { ...d, lv: [0.5, 0.6] }, met: true }).nodes
    expect(col.filter((n) => n.k === 'r' && n.w === 5)).toHaveLength(2)
  })
})

describe('sliders', () => {
  const dev = deviceSlider('Speakers (2- Logitech G733 Gaming Headset)', 'headphones', 0.8)
  it('a Windows device: the device is the title (its kind the second line), always whole — scrolling when too long', () => {
    expect(dev).toMatchObject({ title: 'Logitech G733 Gaming Headset', sub: 'Speakers', val: '80' })
    let scrolls = 0
    for (const cell of [52, 74, 96])
      for (let w = 1; w <= 4; w++)
        for (let h = 1; h <= 4; h++)
          for (const n of real(KINDS.slider, w, h, cell, { d: dev }).nodes)
            if (n.k === 't' && !/^\d+$|^%$/.test(n.txt)) {
              expect([dev.title, dev.sub]).toContain(n.txt)
              if (n.mq) scrolls++
            }
    expect(scrolls).toBeGreaterThan(0)
  })
  it('tall: the name leaves before the fader drops under 120 real', () => {
    const f = frameTile(KINDS.slider, 97, 150, { cell: 52 })
    expect(f.id).toBe('tall')
    expect(texts(f.nodes)).not.toContain('Spotify')
    expect(texts(real(KINDS.slider, 2, 3, 52).nodes)).toContain('Spotify')
  })
  it('muted: the value greys', () => {
    const m = real(KINDS.slider, 2, 2, 52, { d: { ...KINDS.slider.d, muted: true } }).nodes
    expect(m.find((n) => n.k === 't' && n.txt === '64')).toMatchObject({ c: 'var(--on-var)' })
    const w = real(KINDS.slider, 3, 2, 52, { d: { ...KINDS.slider.d, muted: true } }).nodes
    expect(w.find((n) => n.k === 't' && n.txt === '64')).toMatchObject({ c: 'var(--on-var)' })
    const l = real(KINDS.slider, 3, 3, 52, { d: { ...KINDS.slider.d, muted: true } }).nodes
    expect(l.find((n) => n.k === 't' && n.txt === '64')).toMatchObject({ c: 'var(--on-var)' })
    const n = real(KINDS.slider, 2, 1, 74, { d: { ...KINDS.slider.d, muted: true } }).nodes
    expect(n.find((x) => x.k === 't' && x.txt === '64')).toMatchObject({ c: 'var(--on-var)' })
  })
})

describe('mixers', () => {
  const ch = KINDS.mixer.d.channels
  it('columns: one fader and mute zone each, pages when they do not fit (the pager turns them, wrapping)', () => {
    const faders = (n: TileNode[]) => hits(n).filter((h) => h.startsWith('fader:'))
    const four = real(KINDS.mixer, 4, 2, 52).nodes
    expect(faders(four)).toEqual(['fader:0', 'fader:1', 'fader:2', 'fader:3', 'fader:4'])
    expect(hits(four)).toContain('tap:page')
    expect(hits(real(KINDS.mixer, 4, 4, 52).nodes)).toContain('tap:mute.0')
    const p = (page: number) => hits(real(KINDS.mixer, 2, 2, 52, { d: { channels: ch, page } }).nodes)
    expect(p(1).filter((h) => h.startsWith('fader:'))).toEqual(['fader:2', 'fader:3'])
    expect(p(3)).toEqual(p(0))
    expect(p(-1)).toEqual(p(2))
  })
  it('the header chip (Wave Link mix switch): name and glyph, red when that mix is muted, glyph only when narrow', () => {
    const head = (w: number, h: number, alert = false) =>
      real(KINDS.mixer, w, h, 52, { d: { ...KINDS.mixer.d, head: { txt: 'Personal', g: 'headphones', alert } } }).nodes
    const big = head(4, 4)
    expect(hits(big)[0]).toBe('tap:mix')
    expect(texts(big)).toContain('Personal')
    expect(head(4, 4, true).some((n) => n.k === 'r' && n.bg === 'var(--crit)')).toBe(true)
    const narrow = head(1, 4)
    expect(hits(narrow)[0]).toBe('tap:mix')
    expect(texts(narrow)).not.toContain('Personal')
    expect(hits(head(2, 2))).not.toContain('tap:mix') // the faders would drop under 120: no header
  })
  it('a channel in its own hue: fill, ticks, chip and handle take --hue-<h>-* paints', () => {
    const n = real(KINDS.slider, 1, 3, 52, { d: { ...KINDS.slider.d, v: 0.9, hue: 210.4 } }).nodes
    const paints = new Set(n.flatMap((x) => (x.k === 'r' ? [x.bg] : x.k === 'i' || x.k === 't' ? [x.c] : [])))
    for (const p of ['primary', 'on-primary', 'pc', 'on-pc', 'hd']) expect(paints).toContain(`var(--hue-210-${p})`)
  })
  it('a channel picture instead of the glyph, inside the fader and outside it', () => {
    const d = { ...KINDS.slider.d, src: 'data:image/png;base64,AA' }
    expect(real(KINDS.slider, 1, 3, 52, { d }).nodes.some((n) => n.k === 'i' && n.src === d.src)).toBe(true)
    const out = real(KINDS.slider, 1, 4, 52, { d, iconsOut: true } as never).nodes
    expect(out.some((n) => n.k === 'i' && n.src === d.src)).toBe(true)
    const muted = real(KINDS.slider, 1, 3, 52, { d: { ...d, muted: true, gOff: 'mic_off' } }).nodes
    expect(icons(muted)).toEqual(['mic_off'])
    expect(muted.some((n) => n.k === 'i' && n.src)).toBe(false)
  })
  it('names: every full name at one size, or none', () => {
    const d4 = { channels: ch.slice(0, 4) }
    expect(texts(real(KINDS.mixer, 4, 4, 52, { d: d4 }).nodes)).toEqual(
      expect.arrayContaining(['System', 'Mic', 'Game', 'Music']),
    )
    const long = { channels: d4.channels.map((c, i) => (i ? c : { ...c, name: 'Microphones' })) }
    expect(texts(real(KINDS.mixer, 4, 4, 52, { d: long }).nodes).some((t) => /[A-Za-z]{3}/.test(t))).toBe(false)
  })
  it('meters widen the columns', () => {
    const met = { channels: ch.map((c) => ({ ...c, lv: [0.5, 0.5] as [number, number] })) }
    const plain = hits(real(KINDS.mixer, 4, 4, 52, { d: met }).nodes).length
    expect(hits(real(KINDS.mixer, 4, 4, 52, { d: met, met: true }).nodes).length).toBeLessThan(plain)
  })
  it('rows: ≥ 140-long faders; extra channels page by dots, edge dots or a counter', () => {
    const strip = (w: number, cell: number, n = 6) =>
      real(KINDS.mixer, w, 1, cell, { d: { channels: Array.from({ length: n }, (_, i) => ch[i % 6]) } }).nodes
    expect(strip(4, 52).filter((n) => n.k === 'r' && n.w === 4 && n.h === 4)).toHaveLength(6)
    expect(texts(strip(4, 52, 9))).toContain('1/9')
    expect(hits(strip(4, 52, 9))).toContain('tap:page')
    expect(hits(strip(4, 52, 1))).toEqual(['fader:0', 'tap:mute.0'])
    const tall = frameTile(KINDS.mixer, 300, 74, { cell: 52, layout: KINDS.mixer.layouts[5] })
    expect(tall.nodes.filter((n) => n.k === 'r' && n.w === 14 && n.h === 6)).toHaveLength(1)
  })
})

describe('Wave Link mic', () => {
  const mic = KINDS.mic.d
  it('the dB value always shows, inside the gain fader or just outside it', () => {
    for (const [w, h] of [
      [1, 2],
      [1, 3],
      [2, 1],
      [3, 1],
      [2, 2],
      [3, 2],
      [2, 3],
      [3, 3],
      [2, 4],
      [4, 4],
    ])
      expect(
        texts(real(KINDS.mic, w, h, 52).nodes).some((t) => /^32( dB)?$/.test(t)),
        `${w}x${h}`,
      ).toBe(true)
  })
  // A round-11 layout's own builder (the engine draws 1×1 / 2×1 / 2×2 with them; the rest pick sizes).
  const lay = (i: number, W: number, H: number, d = mic) =>
    KINDS.mic.layouts[i].b?.(W, H, d, {
      tx: TILE_TEXT,
      R: 12,
      s: 1,
      cell: 52,
      met: false,
      iconsOut: false,
      fw: 2,
      fh: 2,
      rt: 'r12',
    }) ?? []
  it('zones: mute, lock, gain, mix and each effect', () => {
    expect(hits(real(KINDS.mic, 1, 1, 52).nodes)).toEqual(['tap:mute'])
    expect(hits(real(KINDS.mic, 4, 6, 74).nodes)).toEqual(
      expect.arrayContaining(['tap:mute', 'tap:lock', 'fader:gain', 'fader:mix', 'tap:fx.0', 'tap:fx.1']),
    )
    expect(hits(real(KINDS.mic, 2, 1, 52).nodes)).toEqual(['fader:gain', 'tap:mute'])
    expect(hits(lay(10, 238, 238))).toEqual(expect.arrayContaining(['tap:fx.0', 'tap:fx.3']))
  })
  it('muted: the crit button and "Muted" in the header; unlocked: the open lock', () => {
    const m = real(KINDS.mic, 3, 3, 52, { d: { ...mic, muted: true, locked: false } }).nodes
    expect(icons(m)).toEqual(expect.arrayContaining(['mic_off', 'lock_open']))
    expect(texts(m)).toContain('Muted')
    expect(texts(real(KINDS.mic, 2, 4, 52, { d: { ...mic, muted: true } }).nodes)).not.toContain('32')
  })
  it('effects: named toggles when the names fit, icons when not, gone when there is no room', () => {
    const short = {
      ...mic,
      fx: mic.fx.slice(0, 2).map(([, g, on], i): [string, string, boolean] => [`FX ${i}`, g, on]),
    }
    expect(texts(real(KINDS.mic, 4, 6, 74, { d: short }).nodes)).toContain('FX 0')
    // Too narrow for a name: glyph toggles.
    expect(icons(frameTile(KINDS.mic, 104, 480, { cell: 52 }).nodes)).toContain('noise_aware')
    expect(icons(real(KINDS.mic, 2, 4, 52).nodes)).not.toContain('noise_aware')
    const one = { ...mic, fx: [['Noise removal', 'noise_aware', true]] as [string, string, boolean][] }
    expect(texts(real(KINDS.mic, 4, 6, 74, { d: one }).nodes)).toContain('Noise removal')
    expect(texts(lay(10, 238, 238, short))).toContain('FX 0')
  })
  it('round 11: a short balance puts its labels beside the track; unlocked: the open lock', () => {
    const flat = lay(6, 176, 114)
    expect(flat.filter((n) => n.k === 'r' && n.bg === 'var(--tertiary)').length).toBeGreaterThan(1) // fill + handle
    const mx = flat.find((n) => n.k === 't' && n.txt === 'Mic')
    const pc = flat.find((n) => n.k === 't' && n.txt === 'PC')
    expect(mx && pc && mx.y === pc.y).toBe(true)
    expect(icons(lay(4, 114, 114, { ...mic, locked: false }))).toContain('lock_open')
    // Twelve effects have no room even as glyphs: the sheet keeps them.
    const many = { ...mic, fx: Array.from({ length: 12 }, () => mic.fx[0]) }
    expect(hits(lay(10, 238, 238, many))).not.toContain('tap:fx.0')
  })
  it('the engine: a tiny 1×2 is one mute button; a short tall tile drops the values; the balance reads its side', () => {
    const tiny = frameTile(KINDS.mic, 44, 96, { cell: 44 })
    expect(hits(tiny.nodes)).toEqual(['tap:mute'])
    expect(texts(frameTile(KINDS.mic, 44, 96, { cell: 44, d: { ...mic, muted: true } }).nodes)).toEqual(['Muted'])
    expect(texts(frameTile(KINDS.mic, 150, 232, { cell: 74 }).nodes)).not.toContain('32 dB')
    // A short column: no room for the dB line, so the gain fader carries "32" (inside or just above it).
    expect(texts(frameTile(KINDS.mic, 52, 105, { cell: 52 }).nodes)).toContain('32')
    const mutedCol = frameTile(KINDS.mic, 52, 105, { cell: 52, d: { ...mic, muted: true } }).nodes
    expect(mutedCol.find((n) => n.k === 't' && n.txt === '32')).toMatchObject({ c: 'var(--on-var)' })
    const side = (mix: number) => texts(frameTile(KINDS.mic, 150, 400, { cell: 74, d: { ...mic, mix } }).nodes)
    expect([side(0.5), side(0.7), side(0.4)].map((t) => t.find((s) => /Centre|\+/.test(s)))).toEqual([
      'Centre',
      'PC +40',
      'Mic +20',
    ])
  })
  it('no balance (the tile hides it): the gain takes its room', () => {
    const { mix: _, ...noMix } = mic
    for (const [w, h] of [
      [2, 3],
      [3, 2],
      [2, 4],
      [4, 4],
    ]) {
      const n = real(KINDS.mic, w, h, 52, { d: noMix }).nodes
      expect(hits(n), `${w}x${h}`).not.toContain('fader:mix')
      expect(hits(n), `${w}x${h}`).toContain('fader:gain')
    }
  })
  it('a short flat gain fader puts the dB value just before it', () => {
    const f = frameTile(KINDS.mic, 120, 52, { cell: 52, layout: KINDS.mic.layouts[3], scale: 1 })
    const v = f.nodes.find((n) => n.k === 't' && n.txt === '32')
    const z = f.nodes.find((n) => n.hit === 'fader:gain')
    expect(v && z && v.x + v.w <= z.x).toBe(true)
  })
})

describe('metrics', () => {
  const pw = { label: 'CPU power / voltage', val: '87', u: 'W' }
  it('labels are never shortened: whole, smaller, then scrolling; none only in a box narrower than 24', () => {
    expect(fitLab(pw, 60)).toBe(pw.label)
    expect(fitLab(pw, 20)).toBe('')
    const lab = real(KINDS.value, 1, 1, 52, { d: pw }).nodes[0]
    expect(lab).toMatchObject({ txt: pw.label, mq: true, lc: 1, fs: 11 })
    const fits = real(KINDS.value, 2, 2, 74).nodes[0]
    expect(fits).toMatchObject({ txt: 'Frametime' })
    expect(fits).not.toHaveProperty('mq')
  })
  it('metrics draw in real px: the label keeps 13, only the reading grows with the tile', () => {
    const f = real(KINDS.value, 2, 2, 74)
    expect(f.s).toBe(1)
    const [lab, val] = f.nodes
    expect(lab.k === 't' && lab.fs).toBe(13)
    expect(val.k === 't' && val.fs).toBeGreaterThan(40)
  })
  it('Value 2×1: label 13, the number ≤ 36 on the right with its unit, the line on its left', () => {
    const f = real(KINDS.value, 2, 1, 74)
    expect(f.id).toBe('wide-full')
    const t = f.nodes.filter((n) => n.k === 't')
    expect(t.map((n) => [n.txt, n.fs])).toEqual([
      ['Frametime', 13],
      ['6.9', 36],
      ['ms', 19.8],
    ])
    // The number keeps its size; the line takes what's left on its left.
    const fps = real(KINDS.value, 2, 1, 74, { d: { ...KINDS.value.d, label: 'FPS', val: '141', u: '' } }).nodes
    expect(fps.some((n) => n.k === 'p')).toBe(true)
    // A long reading steps down (not below 14) rather than run into the label.
    const long = real(KINDS.value, 2, 1, 74, { d: { ...KINDS.value.d, val: '12345.6' } }).nodes
    expect(long.find((n) => n.k === 't' && n.txt === '12345.6')).toMatchObject({ fs: expect.any(Number) })
    expect((long[1] as { fs: number }).fs).toBeLessThan(36)
    // No unit, no history: just the number, right-aligned.
    const bare = real(KINDS.value, 2, 1, 74, { d: { label: 'FPS', val: '141', u: '' } }).nodes
    expect(bare.map((n) => n.k)).toEqual(['t', 't'])
  })
  it('a long reading shrinks to fit instead of clipping', () => {
    const v = (val: string, w = 1, h = 1) =>
      real(KINDS.value, w, h, 52, { d: { ...KINDS.value.d, val } }).nodes.find((n) => n.k === 't' && n.txt === val)
    expect(v('6.8')).toMatchObject({ fs: 15 })
    expect((v('1240') as { fs: number }).fs).toBeLessThan(15)
    expect((v('12400.5', 2, 2) as { fs: number }).fs).toBeLessThan(34)
  })
  it('history and the warn line only when there are some; the zone colours value, bar and arc', () => {
    const paths = (d: object) =>
      real(KINDS.graph, 2, 2, 52, { d: { ...KINDS.graph.d, ...d } }).nodes.filter((n) => n.k === 'p')
    // The two rules always; the budget dash and the line only with a budget / a history.
    expect(paths({})).toHaveLength(3)
    expect(paths({ hist: [], warnAt: undefined })).toHaveLength(1)
    const hot = real(KINDS.speedo, 2, 2, 52, { d: { ...KINDS.speedo.d, c: 'var(--crit)' } }).nodes
    expect(hot.filter((n) => (n.k === 'p' ? n.st : n.k === 't' ? n.c : '') === 'var(--crit)')).toHaveLength(2)
    const bar = real(KINDS.bar, 1, 4, 52, { d: { ...KINDS.bar.d, f: undefined, mark: undefined, c: 'var(--warn)' } })
    expect(bar.id).toBe('column')
    // No reading: the column is all empty part, no fill, no mark.
    expect(bar.nodes.filter((n) => n.k === 'r')).toHaveLength(1)
    expect(real(KINDS.bar, 1, 4, 52).nodes.filter((n) => n.k === 'r')).toHaveLength(3)
    const low = real(KINDS.speedo, 2, 2, 52, { d: { ...KINDS.speedo.d, f: 0.2 } }).nodes.filter((n) => n.k === 'p')
    expect(low.map((n) => (n.k === 'p' ? n.d.includes(' 0 0 1 ') : null))).toEqual([false, true])
    const noSub = real(KINDS.speedo, 3, 2, 52, { d: { ...KINDS.speedo.d, sub: 'a very long secondary reading' } })
    expect(texts(noSub.nodes)).not.toContain('a very long secondary reading')
    expect(texts(real(KINDS.value, 2, 2, 52, { d: { label: 'Ping', val: '12', u: '' } }).nodes)).toEqual(['Ping', '12'])
  })
})

describe('collections', () => {
  it('scenes: on air and preview tags on roomy plates; names whole, scrolling in a narrow column; pages', () => {
    const big = real(KINDS.scenes, 4, 8, 74).nodes
    expect(texts(big)).toEqual(expect.arrayContaining(['● On air', 'Preview', 'Starting soon']))
    expect(real(KINDS.scenes, 1, 4, 52).nodes.find((n) => n.k === 't' && n.txt === 'Starting soon')).toMatchObject({
      mq: true,
    })
    expect(texts(real(KINDS.scenes, 1, 2, 52).nodes)).toContain('1/4')
    expect(hits(real(KINDS.scenes, 2, 2, 52, { d: { ...KINDS.scenes.d, page: 1 } }).nodes)).toContain('tap:page')
    // Built below 1 (a box under the design size): type stops at the 11-real floor, then scrolls.
    const small = frameTile(KINDS.scenes, 45, 45, { cell: 52, d: { scenes: ['Starting soon'], live: 0 } })
    expect(small.s).toBeLessThan(1)
    expect(small.nodes.find((n) => n.k === 't')).toMatchObject({ txt: 'Starting soon', mq: true })
    const wide = { scenes: ['Extraordinarily-Longwinded-Scene'], live: 0 }
    expect(texts(real(KINDS.scenes, 2, 1, 52, { d: wide }).nodes)).toEqual([wide.scenes[0]])
  })
  it('playlists (the old wall): a cover per cell, names inside from 90 and under from 120, pages, the mosaic', () => {
    expect(texts(real(KINDS.playlists, 2, 2, 52).nodes)).toEqual(['DJ'])
    expect(texts(real(KINDS.playlists, 4, 8, 96).nodes)).toContain('Liked Songs') // fill: three columns, names under
    // A glyph per kind of playlist; the playing one wears the equaliser.
    const wall = real(KINDS.playlists, 4, 4, 74).nodes
    expect(icons(wall)).toEqual(expect.arrayContaining(['favorite', 'auto_awesome', 'explore']))
    expect(texts(wall)).toContain('Daily Mix 1') // inside its cover
    const many = { items: Array.from({ length: 40 }, (_, i): [string, number] => [`List ${i}`, i * 9]), playing: 39 }
    expect(hits(real(KINDS.playlists, 2, 1, 52, { d: many }).nodes)).toContain('tap:page')
    const p2 = real(KINDS.playlists, 1, 2, 52, { d: { ...many, page: 99 } }).nodes
    expect(hits(p2)).toEqual(expect.arrayContaining(['tap:page', 'tap:39'])) // the last page holds the playing one
    expect(hits(real(KINDS.playlists, 2, 2, 52, { d: many }).nodes)).toContain('tap:page')
    // 1×1: one cover, "1/n" turns the page.
    const one = real(KINDS.playlists, 1, 1, 74, { d: { ...many, page: 2 } }).nodes
    expect([hits(one), texts(one)]).toEqual([['tap:2', 'tap:page'], ['3/40']])
    expect(texts(real(KINDS.playlists, 1, 1, 74, { d: { items: [['Solo', 1]] } }).nodes)).toEqual([])
    const long = { items: [['Supercalifragilisticexpialidocious', 10] as [string, number]] }
    expect(real(KINDS.playlists, 4, 4, 96, { d: long }).nodes.find((n) => n.k === 't')).toBeDefined()
    // The mosaic: covers of 1–3 units, the first the biggest; more than a page, dots.
    const mos = real(KINDS.playlists, 4, 4, 74, { d: { ...KINDS.playlists.d, mosaic: true } }).nodes
    const sizes = mos.filter((n) => n.k === 'r' && n.hit?.startsWith('tap:') && n.hit !== 'tap:page').map((n) => n.w)
    expect(sizes[0]).toBe(Math.max(...sizes))
    expect(new Set(sizes).size).toBeGreaterThan(1)
    expect(hits(real(KINDS.playlists, 2, 2, 52, { d: { ...many, mosaic: true, page: 1 } }).nodes)).toContain('tap:page')
    expect(hits(real(KINDS.playlists, 4, 2, 74, { d: { ...many, mosaic: true } }).nodes)).toContain('tap:0')
  })
  it('covers: the picture fills its plate; portrait art (Steam, 2:3) keeps its shape', () => {
    const art = { items: [['Hollow Reach', 0, 'https://x/a.jpg'] as [string, number, string]], aspect: 1.5 }
    const n = real(KINDS.playlists, 2, 2, 74, { d: art }).nodes
    const c = n.find((x) => x.k === 'r' && x.img)
    expect(c && c.k === 'r' && [c.img, Math.round((c.h / c.w) * 10) / 10]).toEqual(['https://x/a.jpg', 1.5])
    const wall = { items: Array.from({ length: 30 }, (_, i): [string, number] => [`G ${i}`, i]), aspect: 1.5 }
    const g = real(KINDS.playlists, 2, 2, 52, { d: wall }).nodes.find((x) => x.k === 'r' && x.hit === 'tap:0')
    expect(g && Math.round((g.h / g.w) * 10) / 10).toBe(1.5)
    // marks: a special by flag, a status glyph, dimmed, a progress bar
    const marked = {
      items: [
        ['Gefällt mir', 0, undefined, { sp: 'liked' }],
        ['Mix', 0, undefined, { sp: 'dj' }],
        ['Run', 0, 'https://x/b.jpg', { g: 'play_arrow' }],
        ['Off', 0, undefined, { dim: true, pct: 0.4 }],
      ] as [string, number, string?, object?][],
    }
    const m = real(KINDS.playlists, 4, 4, 52, { d: marked as never }).nodes
    expect(icons(m)).toEqual(['favorite', 'queue_music', 'download'])
    expect(texts(m)).toContain('DJ')
    expect(m.some((x) => x.k === 'r' && x.op === 0.55)).toBe(true)
    expect(m.some((x) => x.k === 'r' && x.bg === 'var(--ok)')).toBe(true) // running
    expect(m.filter((x) => x.k === 'r' && x.bg === 'var(--track)')).toHaveLength(1)
    // The Steam Library: the name baked on art-less capsules, under them from 88 wide; 1×1 one capsule and its page.
    const lib = { items: wall.items.slice(0, 6), aspect: 1.5, playing: 0 }
    expect(texts(real(KINDS.playlists, 4, 4, 96, { d: lib }).nodes)).toEqual(
      expect.arrayContaining(['G 0', 'G 0'.toUpperCase()]),
    )
    const lib1 = real(KINDS.playlists, 1, 1, 74, {
      d: { ...lib, items: [...lib.items, ['Off', 0, undefined, { dim: true }]] as never },
    })
    expect(texts(lib1.nodes)).toEqual(['1/7'])
    // Small: a not-installed capsule keeps its dim, no chip; a box under 100 is one capsule; too short for 40, still one.
    const off = { ...lib, items: [['Off', 0, undefined, { dim: true }]] as never }
    expect(icons(real(KINDS.playlists, 1, 1, 52, { d: off }).nodes)).toEqual([])
    expect(hits(frameTile(KINDS.playlists, 90, 90, { cell: 52, d: lib }).nodes)).toEqual(['tap:0', 'tap:page'])
    expect(hits(frameTile(KINDS.playlists, 110, 50, { cell: 52, d: lib }).nodes)).toContain('tap:0')
    // The mosaic at every count: finite, one page or dots.
    for (let n = 1; n <= 30; n++)
      for (const [w, h, cell] of [
        [4, 4, 74],
        [4, 2, 52],
        [4, 2, 74],
        [4, 3, 74],
        [2, 3, 96],
      ]) {
        const d = { items: wall.items.slice(0, n), mosaic: true }
        expect(real(KINDS.playlists, w, h, cell, { d }).nodes.every((x) => Number.isFinite(x.x + x.y))).toBe(true)
      }
    expect(KINDS.playlists.reject?.(4, 1, lib)).toBe(true)
    expect(KINDS.playlists.reject?.(4, 1, KINDS.playlists.d)).toBe(false)
  })
  it('voice (round 16 voiceOld): the speaker at 1×1, a strip, the grid with a +N chip, out of voice a Join pill', () => {
    expect(icons(real(KINDS.voice, 1, 1, 52).nodes)).toEqual([])
    expect(hits(real(KINDS.voice, 1, 1, 52).nodes)).toEqual(['tap:tap'])
    const out = { channel: '', members: [], join: 'Lounge' }
    expect(icons(real(KINDS.voice, 1, 1, 52, { d: out }).nodes)).toEqual(['headset_off'])
    expect(hits(real(KINDS.voice, 2, 1, 74, { d: out }).nodes)).toEqual(['tap:join'])
    expect(hits(real(KINDS.voice, 2, 1, 74, { d: { ...out, join: undefined } }).nodes)).toEqual([])
    expect(texts(real(KINDS.voice, 4, 2, 74, { d: out }).nodes)).toEqual([
      'Voice',
      'Not in a voice channel',
      'Join Lounge',
    ])
    expect(texts(real(KINDS.voice, 2, 2, 52, { d: out }).nodes)).toEqual(['Voice', 'Join Lounge']) // no room for both
    expect(texts(real(KINDS.voice, 2, 2, 74, { d: { ...out, join: undefined } }).nodes)).toContain(
      'Not in a voice channel',
    )
    const many = {
      channel: 'General',
      members: Array.from({ length: 30 }, (_, i) => [`${i}`, i * 7] as [string, number]),
    }
    expect(hits(real(KINDS.voice, 4, 4, 74, { d: many }).nodes)).toHaveLength(30) // 4×4 seats all thirty
    const five = { channel: 'General', members: many.members.slice(0, 5) }
    expect(real(KINDS.voice, 4, 2, 74, { d: five }).nodes.find((n) => n.hit === 'tap:0')?.w).toBe(50) // 4–6: 50
    const g = real(KINDS.voice, 4, 2, 74, { d: many }).nodes
    expect(texts(g)).toContain('General')
    expect(hits(g)).toContain('tap:more')
    expect(texts(real(KINDS.voice, 4, 1, 74, { d: many }).nodes).at(-1)).toMatch(/^\+\d+$/) // a strip ends in the chip
    expect(texts(real(KINDS.voice, 1, 3, 52, { d: many }).nodes).at(-1)).toMatch(/^\+\d+$/)
    expect(hits(real(KINDS.voice, 1, 3, 52, { d: many }).nodes)).toEqual(['tap:more', 'tap:tap']) // faces under 40: the tile
    expect(hits(real(KINDS.voice, 1, 2, 74, { d: KINDS.voice.d }).nodes)).toEqual(['tap:0', 'tap:more'])
    // a member's picture replaces the initials
    const pic = {
      channel: 'General',
      members: [['S', 190, true, false, 'https://x/s.png'] as [string, number, boolean, boolean, string]],
    }
    const pn = real(KINDS.voice, 2, 2, 52, { d: pic }).nodes
    expect(pn.some((n) => n.k === 'r' && n.img === 'https://x/s.png')).toBe(true)
    expect(texts(pn)).not.toContain('S')
    expect(icons(real(KINDS.voice, 4, 4, 52).nodes)).toContain('mic_off')
  })
})

describe('single items', () => {
  it('friend: name and what they are doing, whatever fits', () => {
    const fd = KINDS.friend.d
    expect(texts(real(KINDS.friend, 3, 1, 52).nodes)).toEqual(['K', 'Kestrel', 'Hollow Reach'])
    const long = { ...fd, game: 'The Elder Scrolls V: Skyrim Special Edition' }
    expect(texts(real(KINDS.friend, 2, 1, 52, { d: long }).nodes)).toEqual(['K', 'Kestrel', 'In game'])
    expect(texts(real(KINDS.friend, 2, 2, 52, { d: long }).nodes)).toContain('In game')
    const none = { ...long, st: 'Away from keyboard for a while' }
    expect(texts(real(KINDS.friend, 2, 1, 52, { d: none }).nodes)).toEqual(['K', 'Kestrel', ''])
    const huge = { ...fd, game: 'Ꙭꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮ ꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮ', name: 'Kestrel the Magnificent One' }
    expect(texts(real(KINDS.friend, 3, 2, 52, { d: huge }).nodes)).not.toContain(huge.game)
    expect(texts(real(KINDS.friend, 2, 3, 52, { d: huge }).nodes)).not.toContain(huge.game)
    expect(texts(real(KINDS.friend, 2, 3, 52).nodes)).toContain('Hollow Reach')
  })
  it('game: the title once, beside or below the art; two lines when there is room', () => {
    const g = KINDS.game.d
    expect(texts(real(KINDS.game, 1, 1, 52).nodes)).toEqual(['HR'])
    expect(texts(real(KINDS.game, 2, 3, 52).nodes)).toContain('214 h played')
    expect(real(KINDS.game, 2, 2, 52).nodes.find((n) => n.k === 't' && n.txt === g.name)).toMatchObject({ lc: 2 })
    const long = { ...g, name: 'Shadows of the Forgotten Kingdom' }
    expect(real(KINDS.game, 2, 2, 52, { d: long }).nodes.find((n) => n.k === 't' && n.txt === long.name)).toMatchObject(
      {
        lc: 1,
      },
    )
    expect(
      real(KINDS.game, 2, 2, 52, { d: { ...g, name: 'Reach' } }).nodes.find((n) => n.k === 't' && n.txt === 'Reach'),
    ).toMatchObject({ lc: 1 })
    expect(texts(real(KINDS.game, 2, 3, 52, { d: { ...g, hrs: '12 345 h' } }).nodes)).toContain('12 345 h')
    expect(texts(real(KINDS.game, 2, 1, 52, { d: { ...g, name: 'Ꙭꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮ' } }).nodes)).toEqual(['Ꙭ'])
    expect(real(KINDS.game, 1, 1, 52, { d: g }).nodes.length).toBe(2)
    expect(frameTile(KINDS.game, 30, 30, { cell: 52, layout: KINDS.game.layouts[0], scale: 1 }).nodes).toHaveLength(1)
  })
  it('action: the glyph, the target, what it does', () => {
    expect(texts(real(KINDS.action, 4, 1, 52).nodes)).toEqual(['OBS Studio', 'Launch application'])
    expect(texts(real(KINDS.action, 3, 1, 52).nodes)).toEqual(['OBS Studio'])
    const long: [string, string, string] = ['Type text', 'gg wp, see you next match', 'text_fields']
    expect(texts(real(KINDS.action, 3, 1, 52, { d: long }).nodes)).toEqual([long[1]])
    const none: [string, string, string] = ['Open', 'Ꙭꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮꙮ', 'link']
    for (const [w, h] of [
      [3, 1],
      [2, 1],
      [2, 2],
    ])
      expect(texts(real(KINDS.action, w, h, 52, { d: none }).nodes)).toEqual([])
  })
})

describe('now playing and lyrics', () => {
  const np = KINDS.nowPlaying
  // Media's data: no like / shuffle / repeat, the plugin hides them and the cover.
  const media = {
    title: 'Song',
    artist: 'Band',
    album: 'Album',
    pos: 30,
    len: 200,
    playing: true,
    vol: 0.5,
    showCover: false,
    showLike: false,
    showShuffle: false,
    showRepeat: false,
  }
  it('1×1: the ring, the whole tile plays; idle says so', () => {
    const one = real(np, 1, 1, 52).nodes
    expect(icons(one)).toEqual(['pause'])
    expect(hits(one)).toEqual(['tap:play'])
    expect(one.filter((n) => n.k === 'p')).toHaveLength(2)
    const idle = real(np, 1, 1, 52, { d: { ...np.d, idle: true } }).nodes
    expect(icons(idle)).toEqual(['music_off'])
    expect(idle.filter((n) => n.k === 'p')).toHaveLength(1)
    const art = real(np, 1, 1, 52, { d: { ...np.d, art: 'x.jpg', showCover: false } }).nodes
    expect(art[0]).toMatchObject({ bg: 'var(--s2)' })
    expect(real(np, 1, 1, 52, { d: { ...np.d, art: 'x.jpg' } }).nodes[0]).toMatchObject({ img: 'x.jpg' })
  })
  it('every footprint, cell, scale and data variant draws finite nodes', () => {
    const long = 'A very long title that keeps on going and going'
    const vs = [
      np.d,
      media,
      { ...np.d, idle: true },
      { ...media, idle: true },
      { ...np.d, title: 'Hi', artist: 'Yo' },
      { ...np.d, playing: false, art: 'x.jpg', repeat: 'one' as const, shuffle: true, like: false },
      { ...np.d, showCover: false, wave: false, len: 0, title: long, artist: long },
      { ...media, showCover: true, skip10: false, seekable: false, album: undefined },
      {
        ...np.d,
        showLike: false,
        showShuffle: false,
        showRepeat: false,
        pos: 240,
        vol: 0.3,
        title: long,
        seekable: false,
      },
    ]
    for (const d of vs)
      for (const cell of [52, 64, 96])
        for (const scale of [undefined, 1.2, 1.5, 2])
          for (let w = 1; w <= 4; w++)
            for (let h = 1; h <= 5; h++) {
              const f = real(np, w, h, cell, { d, scale })
              expect(f.nodes.every(finite), `${w}x${h}@${cell}`).toBe(true)
            }
  })
  it('routes by footprint and data; the owner rejects', () => {
    expect(np.route?.(4, 1, np.d, { iconsOut: false })).toBe('old')
    expect(np.route?.(4, 2, np.d, { iconsOut: false })).toBeNull()
    expect(np.route?.(4, 4, np.d, { iconsOut: false })).toBe('old')
    expect(np.route?.(4, 2, media, { iconsOut: false })).toBe('old')
    expect(np.route?.(2, 3, np.d, { iconsOut: false })).toBe('old')
    expect(np.route?.(2, 3, media, { iconsOut: false })).toBeNull()
    expect(np.route?.(3, 3, np.d, { iconsOut: false })).toBe('like')
    expect(np.route?.(3, 4, media, { iconsOut: false })).toBe('old')
    expect(np.route?.(3, 3, media, { iconsOut: false })).toBeNull()
    expect(np.route?.(2, 2, np.d, { iconsOut: false })).toBeNull()
    expect(real(np, 4, 5, 64).id).toBe('blocked')
    expect(real(np, 2, 6, 64, { d: media }).id).toBe('blocked')
    expect(real(np, 4, 5, 64, { d: media }).id).not.toBe('blocked')
  })
  it('the engine builder: column, 4×3-like, wide / stacked, the like beside the title', () => {
    expect(hits(real(np, 1, 3, 52).nodes)).toEqual(['tap:prev', 'tap:play', 'tap:next'])
    const short = hits(real(np, 1, 2, 52, { d: { ...np.d, showCover: false, len: 0 } }).nodes)
    expect(short).toContain('tap:play')
    const sq = real(np, 3, 3, 96).nodes
    expect(hits(sq)).toEqual(expect.arrayContaining(['tap:like', 'tap:shuffle', 'tap:repeat', 'seek:track']))
    const like = real(np, 3, 3, 64).nodes
    expect(hits(like)).toContain('tap:like')
    expect(texts(real(np, 2, 2, 74, { d: { ...np.d, len: 0, idle: true, player: 'Spotify' } }).nodes)).toContain(
      'Nothing playing',
    )
    // ±10 at 420 wide
    const wide = frameTile(np, 440, 300, { cell: 96, d: { ...media, showShuffle: true } })
    expect(hits(wide.nodes)).toEqual(expect.arrayContaining(['tap:back10', 'tap:fwd10']))
    const tight = frameTile(np, 300, 300, { cell: 140, d: { ...np.d, title: 'A', artist: 'B' } })
    expect(hits(tight.nodes)).not.toContain('tap:back10')
    // a narrow wide box: three small buttons, a third of the tile each
    const thin = real(np, 2, 2, 64, { d: { ...np.d, playing: false } })
    expect(hits(thin.nodes).filter((h) => h.startsWith('tap:'))).toEqual(['tap:prev', 'tap:play', 'tap:next'])
    const thinP = real(np, 2, 2, 64)
    expect(icons(thinP.nodes)).toContain('pause')
    const stacked = frameTile(np, 150, 260, { cell: 140, d: { ...media, showCover: true } })
    expect(hits(stacked.nodes)).toContain('seek:track')
  })
  it('the old tile: strip, Media 4×2, Spotify 2-wide, the big one', () => {
    const strip = real(np, 4, 1, 74).nodes
    expect(hits(strip)).toEqual(['tap:prev', 'tap:play', 'tap:next'])
    expect(texts(strip)).toEqual(['Midnight City', 'M83'])
    expect(texts(real(np, 4, 1, 96).nodes)).toEqual(['Midnight City', '· M83'])
    const long = { ...np.d, title: 'A very long title of a song', artist: 'Somebody and their band' }
    expect(texts(real(np, 4, 1, 52, { d: long }).nodes)).toEqual([long.title, long.artist])
    expect(texts(real(np, 4, 1, 96, { d: long }).nodes)).toEqual([`${long.title} · ${long.artist}`])
    const narrow = real(np, 2, 1, 52).nodes
    expect(narrow[0]).toMatchObject({ op: 0.35 })
    expect(hits(narrow)).toEqual(['tap:play'])
    const idle = real(np, 4, 1, 74, { d: { ...np.d, idle: true, player: 'Spotify' } }).nodes
    expect(texts(idle)).toEqual(['Nothing playing'])
    expect(real(np, 2, 1, 52, { d: { ...np.d, showCover: false } }).nodes[0].k).not.toBe('r')
    expect(real(np, 2, 1, 52, { d: { ...np.d, art: 'x.jpg' } }).nodes[0]).toMatchObject({ img: 'x.jpg' })
    // Media 4×2
    const two = real(np, 4, 2, 74, { d: media }).nodes
    expect(texts(two)).toEqual(['Playing on PC', 'Song', 'Band', '0:30', '3:20'])
    expect(hits(two)).toEqual(['seek:track', 'tap:prev', 'tap:play', 'tap:next'])
    const small = real(np, 4, 2, 52, { d: { ...media, showCover: true } }).nodes
    expect(hits(small)).toContain('tap:play')
    expect(texts(real(np, 4, 2, 52, { d: { ...media, showCover: true, len: 0, idle: true } }).nodes)).not.toContain(
      'Band',
    )
    // Spotify 2-wide
    for (const [cell, h] of [
      [52, 3],
      [52, 4],
      [74, 4],
      [96, 4],
    ]) {
      const st = real(np, 2, h, cell).nodes
      expect(hits(st), `${cell} ${h}`).toContain('tap:play')
    }
    expect(hits(real(np, 2, 4, 96).nodes)).toEqual(expect.arrayContaining(['tap:shuffle', 'tap:like', 'tap:repeat']))
    const one = real(np, 2, 4, 74, { d: { ...np.d, showShuffle: false, showRepeat: false } }).nodes
    expect(hits(one)).toContain('tap:like')
    expect(
      texts(real(np, 2, 3, 74, { d: { ...np.d, idle: true, player: 'Spotify', showCover: false } }).nodes),
    ).toContain('Nothing playing')
    // the big one: Media with its volume and ±10, Spotify 4×4 with its row and heart
    const big = real(np, 4, 4, 74, { d: { ...media, showCover: true } }).nodes
    expect(hits(big)).toEqual(expect.arrayContaining(['fader:vol', 'seek:track', 'tap:back10', 'tap:fwd10']))
    expect(hits(real(np, 3, 4, 52, { d: media }).nodes)).not.toContain('tap:back10')
    const sp = real(np, 4, 4, 74, { d: { ...np.d, vol: 0.4 } }).nodes
    expect(hits(sp)).toEqual(expect.arrayContaining(['tap:like', 'tap:shuffle', 'tap:repeat', 'fader:vol']))
    const sq = real(np, 4, 3, 52, { d: { ...media, showCover: true, vol: undefined } }).nodes
    expect(hits(sq)).not.toContain('fader:vol')
    const idleBig = real(np, 4, 4, 74, { d: { ...np.d, idle: true, player: 'Spotify' } }).nodes
    expect(hits(idleBig)).not.toContain('tap:like')
    expect(texts(real(np, 4, 5, 96, { d: { ...media, showCover: true, len: 0 } }).nodes)).toContain('Album')
    // adaptive size off: a 2-high box scaled down draws the strip
    expect(hits(real(np, 4, 2, 52, { d: media, scale: 1.4 }).nodes)).toContain('tap:play')
    expect(hits(real(np, 4, 2, 52, { scale: 1.6 }).nodes)).toContain('tap:play')
  })
  it('lyrics: the sung line in the middle, the farthest leave first, nothing past the ends', () => {
    const ly = KINDS.lyrics.d
    expect(texts(real(KINDS.lyrics, 2, 2, 74).nodes)).toContain(ly.lines[2])
    expect(texts(real(KINDS.lyrics, 2, 2, 74, { d: { ...ly, at: 0 } }).nodes)[0]).toBe(ly.lines[0])
    expect(real(KINDS.lyrics, 2, 2, 74, { d: { ...ly, at: 9 } }).nodes).toEqual([])
    // the tile's settings: bigger text, centred, more lines bright
    const big = real(KINDS.lyrics, 2, 4, 74, { d: { ...ly, size: 1.2, ta: 'center', near: 3 } }).nodes
    const base = real(KINDS.lyrics, 2, 4, 74).nodes
    const least = (ns: TileNode[]) => Math.min(...ns.map((n) => (n.k === 't' ? n.fs : 99)))
    expect(least(big)).toBeGreaterThan(least(base))
    expect(big.every((n) => n.k === 't' && n.ta === 'center' && n.op === 1)).toBe(true)
    expect(base.some((n) => n.op === 0.55)).toBe(true)
    const wordy = {
      lines: ['a b c d e f g h i j k l m n o p q r s t u v w x y z a b c d e f g h i j k l', 'Sung'],
      at: 1,
    }
    expect(texts(real(KINDS.lyrics, 2, 2, 52, { d: wordy }).nodes)).toEqual(['Sung'])
    const huge = { lines: ['One two three four five six seven eight nine ten eleven twelve thirteen'], at: 0 }
    expect(real(KINDS.lyrics, 2, 2, 52, { d: huge }).nodes[0]).toMatchObject({ fs: expect.any(Number) })
  })
})

describe('sizes from the cell', () => {
  it('a size is offered when a layout fits its box at this cell; the least cell that opens it', () => {
    const at52 = kindSizes(KINDS.graph, 52)
    const at128 = kindSizes(KINDS.graph, 128)
    expect(at52).toContainEqual([2, 2])
    expect(at52).not.toContainEqual([1, 1])
    expect(at128).toContainEqual([1, 1])
    expect(kindSizes(KINDS.value, 52, 2)).toEqual([
      [1, 1],
      [1, 2],
      [2, 1],
      [2, 2],
    ])
    const c = minCellFor(KINDS.graph, 1, 1) as number
    expect(c).toBeGreaterThan(52)
    expect(kindSizes(KINDS.graph, c)).toContainEqual([1, 1])
    expect(kindSizes(KINDS.graph, c - 1)).not.toContainEqual([1, 1])
    expect(minCellFor(KINDS.value, 1, 1)).toBe(52)
    expect(minCellFor({ name: 'x', d: null, layouts: [] }, 1, 1)).toBeNull()
  })
})

describe('faderAt', () => {
  it('reads the finger along the fader: upright bottom → top, flat left → right, clamped', () => {
    const up = { x: 10, y: 100, w: 40, h: 200 }
    expect(faderAt(up, 30, 300)).toBe(0)
    expect(faderAt(up, 30, 150)).toBe(0.75)
    expect(faderAt(up, 30, 50)).toBe(1)
    expect(faderAt({ x: 0, y: 0, w: 200, h: 40 }, 50, 20)).toBe(0.25)
    expect(faderAt({ x: 0, y: 0, w: 0, h: 0 }, 1, 1)).toBeNull()
  })
})

describe('names', () => {
  it('fitName: whole, never cut to a word or initials; nothing in a box narrower than 24', () => {
    expect(fitName('Logitech G733 Gaming Headset', 40)).toBe('Logitech G733 Gaming Headset')
    expect(fitName('Extraordinarily Longwinded', 10)).toBe('')
  })
  it('shortName: the device in brackets, the role under it, numeric prefix dropped', () => {
    expect(shortName('1 - OMEN 27i IPS (AMD High Definition Audio Device)')).toEqual({
      title: 'AMD High Definition Audio Device',
      sub: 'OMEN 27i IPS',
    })
    expect(shortName('2- Elgato Wave:XLR')).toEqual({ title: 'Elgato Wave:XLR', sub: '' })
  })
  it('the gap used for boxes is the cell gap', () => {
    expect(box(2, 1, 52)[0]).toBe(104 + gapFor(52))
  })
})
