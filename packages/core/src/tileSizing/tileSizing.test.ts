import { describe, expect, it } from 'vitest'
import { gapFor, spanPx } from '../grid'
import { MIN_SCALE, shapeOf } from '../tileFit'
import {
  deviceSlider,
  faderAt,
  fitLabel,
  fitName,
  frameTile,
  KINDS,
  type Kind,
  labelled,
  NAMED_COVER,
  shortName,
  type TileNode,
} from '.'

const box = (w: number, h: number, cell: number) => [spanPx(w, cell), spanPx(h, cell)] as const
const real = <D>(k: Kind<D>, w: number, h: number, cell: number, o: { d?: D; scale?: number; edit?: boolean } = {}) =>
  frameTile(k, ...box(w, h, cell), { cell, ...o })
const texts = (n: TileNode[]) => n.flatMap((x) => (x.k === 't' ? [x.txt] : []))
const hits = (n: TileNode[]) => n.flatMap((x) => (x.hit ? [x.hit] : []))
const finite = (n: TileNode) => [n.x, n.y, n.w, n.h].every(Number.isFinite)

describe('every layout of every kind', () => {
  for (const [id, k] of Object.entries(KINDS) as [string, Kind<unknown>][])
    it(`${id}: builds at its design box (s 1) with finite nodes inside it`, () => {
      for (const l of k.layouts) {
        const f = frameTile(k, l.W0, l.H0, { cell: 52, layout: l })
        expect(f.s).toBe(1)
        expect(shapeOf(l.W0, l.H0)).toBe(l.shape)
        expect(f.nodes.length).toBeGreaterThan(0)
        for (const n of f.nodes) {
          expect(finite(n)).toBe(true)
          // Plates and icons stay inside (a fader handle may overhang its track by a few units); text boxes are
          // allowed wider than their text.
          if (n.k === 'r' || n.k === 'i') {
            expect(n.x, `${id}/${l.id} x`).toBeGreaterThanOrEqual(-6)
            expect(n.x + n.w, `${id}/${l.id} right`).toBeLessThanOrEqual(l.W0 + 6)
            expect(n.y + n.h, `${id}/${l.id} bottom`).toBeLessThanOrEqual(l.H0 + 6)
          }
        }
      }
    })

  it('in a real box: a layout of the box shape at s ≥ 0.8 stretched to fill it, or blocked', () => {
    for (const k of Object.values(KINDS) as Kind<unknown>[])
      for (const cell of [52, 74, 128, 308])
        for (let w = 1; w <= 4; w++)
          for (let h = 1; h <= 8; h++) {
            const [W, H] = box(w, h, cell)
            const f = frameTile(k, W, H, { cell })
            if (f.id === 'blocked') continue
            expect(f.shape).toBe(shapeOf(W, H))
            expect(f.s).toBeGreaterThanOrEqual(MIN_SCALE)
            expect(f.dw * f.s).toBeCloseTo(W)
            expect(f.dh * f.s).toBeCloseTo(H)
            expect(f.nodes.every(finite)).toBe(true)
          }
  })
})

describe('picking (canon examples)', () => {
  it('takes the richest layout of the shape that keeps s ≥ 0.8', () => {
    expect(real(KINDS.slider, 2, 2, 52).id).toBe('square')
    expect(real(KINDS.slider, 1, 2, 74).id).toBe('col-name')
    expect(real(KINDS.slider, 1, 2, 52).id).toBe('col')
    expect(real(KINDS.mixer, 4, 2, 52).id).toBe('rows-2')
    expect(real(KINDS.mixer, 4, 4, 52).id).toBe('cols-names')
    expect(real(KINDS.value, 1, 1, 52).id).toBe('compact')
    expect(real(KINDS.value, 2, 2, 52).id).toBe('full')
  })
  it('a 2×2 on a big cell gets what a 4×4 gets on the smallest', () => {
    expect(real(KINDS.mixer, 2, 2, 120).id).toBe(real(KINDS.mixer, 4, 4, 52).id)
  })
  it('has no upper limit and keeps the tile radius in design units', () => {
    const f = real(KINDS.action, 1, 1, 308)
    expect(f.id).toBe('full')
    expect(f.s).toBeCloseTo(308 / 114)
    expect(f.radius).toBe(32)
  })
  it('no layout of the shape → blocked; a fixed scale replaces s', () => {
    expect(real(KINDS.graph, 4, 1, 52).id).toBe('blocked')
    expect(real(KINDS.slider, 2, 2, 74, { scale: 1.2 })).toMatchObject({ id: 'square', s: 1.2 })
    expect(real(KINDS.slider, 2, 2, 52, { scale: 1.2 }).id).toBe('blocked') // 114 < 114 · 1.2
    expect(real(KINDS.slider, 2, 2, 52, { scale: 0.5 })).toMatchObject({ id: 'square', s: 0.5 })
  })
})

describe('the blocked tile', () => {
  const B = { name: 'Weather', d: null, layouts: [] }
  const at = (w: number, h: number, edit = false) => real(B, w, h, 52, { edit }).nodes
  it('says so on the dashboard: just the glyph when narrow, a line, or a line and how to fix it', () => {
    expect(at(1, 1).map((n) => n.k)).toEqual(['i'])
    expect(texts(at(2, 1))).toEqual(['Too small'])
    expect(texts(at(2, 2))).toEqual(['Needs more room', 'Tap to see how to fix it'])
    expect(texts(real(B, 4, 2, 52).nodes)[0]).toBe('Weather needs more room')
    expect(texts(frameTile(B, 114, 114, { cell: 52, need: 'a much, much bigger tile' }).nodes)[0]).toBe(
      'Needs a much, much bigger tile',
    )
  })
  it('offers the two fixes in Edit Mode (one Fix button when short)', () => {
    expect(hits(at(2, 2, true))).toEqual(['tap:bigger-tile', 'tap:bigger-cells'])
    expect(hits(at(2, 1, true))).toEqual(['tap:fix'])
    expect(at(1, 1, true)).toHaveLength(1)
  })
})

describe('sliders and mixers', () => {
  it('muted: the volume_off glyph, no value; a Windows device name keeps the device', () => {
    const m = real(KINDS.slider, 2, 2, 52, { d: { ...KINDS.slider.d, muted: true } }).nodes
    expect(m.some((n) => n.k === 'i' && n.g === 'volume_off')).toBe(true)
    const dev = deviceSlider('Speakers (2- Logitech G733 Gaming Headset)', 'headphones', 0.8)
    expect(dev).toMatchObject({ title: 'Logitech G733 Gaming Headset', sub: 'Speakers', val: '80' })
    expect(texts(real(KINDS.slider, 3, 1, 52, { d: dev }).nodes)[0]).toBe('Gaming Headset')
    expect(texts(real(KINDS.slider, 2, 2, 74, { d: dev }).nodes)).toContain('Gaming Headset') // 2 lines, by word    expect(texts(real(KINDS.slider, 1, 2, 52, { d: { ...dev, muted: true } }).nodes)).toEqual([''])
    expect(texts(real(KINDS.slider, 2, 1, 52, { d: { ...dev, muted: true } }).nodes)).toEqual(['Muted'])
  })
  it('icon and value take the colour of the half they sit on', () => {
    const tones = (v: number, w: number, h: number) =>
      real(KINDS.slider, w, h, 52, { d: { ...KINDS.slider.d, v } }).nodes.flatMap((n) =>
        n.k === 'i' || n.k === 't' ? [n.c] : [],
      )
    expect(tones(0.97, 1, 2)).toEqual(['var(--on-primary)', 'var(--on-primary)']) // all filled
    expect(tones(0.03, 1, 2)).toEqual(['var(--on-pc)', 'var(--on-pc)'])
    expect(tones(0.97, 2, 1)).toEqual(['var(--on-primary)', 'var(--on-primary)'])
    expect(tones(0.03, 2, 1)).toEqual(['var(--on-pc)', 'var(--on-pc)'])
  })
  it('few channels get wide columns with a bigger value', () => {
    const n = real(KINDS.mixer, 4, 4, 52, { d: { channels: KINDS.mixer.d.channels.slice(0, 2) } }).nodes
    expect(n.some((x) => x.k === 't' && x.mono && x.fs === 16)).toBe(true)
  })
  it('a one-word channel name too long for its column turns to initials, in mono', () => {
    const d = { channels: KINDS.mixer.d.channels.map((c, i) => (i ? c : { ...c, name: 'Microphones' })) }
    const n = real(KINDS.mixer, 4, 4, 52, { d }).nodes
    expect(n.some((x) => x.k === 't' && x.txt === 'M' && x.mono)).toBe(true)
  })
  it('fader zones and mute buttons are touch zones', () => {
    expect(hits(real(KINDS.slider, 2, 2, 52).nodes)).toEqual(['tap:mute', 'fader:v'])
    // No button: the icon in the fader is the mute button, on top of the fader's zone.
    expect(hits(real(KINDS.slider, 1, 3, 52).nodes)).toEqual(['fader:v', 'tap:mute'])
    expect(hits(real(KINDS.slider, 2, 1, 52).nodes)).toEqual(['fader:v', 'tap:mute'])
    expect(hits(real(KINDS.mixer, 4, 2, 52).nodes)).toEqual([
      'fader:0',
      'tap:mute.0',
      'fader:1',
      'tap:mute.1',
      'fader:2',
      'tap:mute.2',
      'fader:3',
      'tap:mute.3',
      'tap:page',
    ])
  })
  it('extra channels page (dots, the row turns the page, wrapping); names come back under tall columns', () => {
    const rows = real(KINDS.mixer, 2, 2, 52).nodes
    expect(rows.filter((n) => n.k === 'r' && n.w === 14 && n.h === 6)).toHaveLength(1) // the current-page pill
    const p2 = (page: number) => hits(real(KINDS.mixer, 4, 2, 52, { d: { ...KINDS.mixer.d, page } }).nodes)
    expect(p2(1)).toEqual(['fader:4', 'tap:mute.4', 'fader:5', 'tap:mute.5', 'tap:page'])
    expect(p2(2)).toEqual(p2(0))
    expect(p2(-1)).toEqual(p2(1))
    expect(hits(real(KINDS.mixer, 1, 4, 52, { d: { ...KINDS.mixer.d, page: 1 } }).nodes)).toContain('fader:1')
    expect(texts(real(KINDS.mixer, 2, 4, 74).nodes)).toContain('Mic')
    expect(texts(real(KINDS.mixer, 1, 4, 52).nodes).every((t) => /^\d*$/.test(t))).toBe(true)
  })
})

describe('metrics', () => {
  it('labels never break: the short label, then a tiny one', () => {
    const pw = { label: 'CPU power / voltage', short: 'CPU W', tiny: 'W', val: '87', u: 'W' }
    expect(fitLabel(pw, 200)).toBe(pw.label)
    expect(fitLabel(pw, 60)).toBe('CPU W')
    expect(fitLabel(pw, 20)).toBe('W')
    expect(fitLabel({ label: 'Frametime', short: 'Frame' }, 10)).toBe('Fra')
    expect(texts(real(KINDS.value, 1, 1, 52, { d: pw }).nodes)[0]).toBe('W') // 40 units: "CPU W" needs 42
    expect(texts(real(KINDS.value, 2, 1, 52, { d: pw }).nodes)[0]).toBe('CPU W')
  })
  it('labelled: the second word, a long word cut to five letters, an abbreviation as the tiny form', () => {
    expect(labelled('GPU temp')).toEqual({ label: 'GPU temp', short: 'Temp', tiny: 'GPU' })
    expect(labelled('Frametime')).toEqual({ label: 'Frametime', short: 'Frame', tiny: 'Fra' })
    expect(labelled('CPU power / voltage')).toMatchObject({ short: 'Power', tiny: 'CPU' })
    expect(labelled('FPS')).toEqual({ label: 'FPS', short: 'FPS', tiny: 'FPS' })
    expect(labelled('CPU 2')).toMatchObject({ short: 'CPU 2' })
    expect(labelled('')).toEqual({ label: '', short: '', tiny: '' })
  })
  it('a long reading shrinks to fit instead of clipping', () => {
    const v = (val: string) =>
      real(KINDS.value, 1, 1, 52, { d: { ...KINDS.value.d, val } }).nodes.find((n) => n.k === 't' && n.txt === val)
    expect(v('6.8')).toMatchObject({ fs: 22 })
    expect((v('1240') as { fs: number }).fs).toBeCloseTo(40 / 2.4)
  })
  it('history and the warn line only when there are some; the zone colours value, bar and arc', () => {
    const paths = (d: object) =>
      real(KINDS.graph, 2, 2, 52, { d: { ...KINDS.graph.d, ...d } }).nodes.filter((n) => n.k === 'p')
    expect(paths({})).toHaveLength(2)
    expect(paths({ hist: [], warnAt: undefined })).toHaveLength(0)
    expect(
      real(KINDS.value, 2, 2, 52, { d: { ...KINDS.value.d, hist: undefined } }).nodes.some((n) => n.k === 'p'),
    ).toBe(false)
    const hot = real(KINDS.speedo, 2, 2, 52, { d: { ...KINDS.speedo.d, c: 'var(--crit)' } }).nodes
    expect(hot.filter((n) => (n.k === 'p' ? n.st : n.k === 't' ? n.c : '') === 'var(--crit)')).toHaveLength(2)
    const full = real(KINDS.bar, 2, 2, 52, { d: { ...KINDS.bar.d, f: 0.95, u: '', c: 'var(--warn)' } }).nodes
    expect(full.some((n) => n.k === 'r' && n.bg === 'var(--warn)')).toBe(true)
    expect(
      real(KINDS.bar, 3, 1, 52, { d: { ...KINDS.bar.d, mark: undefined } }).nodes.filter((n) => n.k === 'r'),
    ).toHaveLength(2)
    expect(texts(real(KINDS.value, 2, 2, 52, { d: { label: 'Ping', short: 'Ping', val: '12', u: '' } }).nodes)).toEqual(
      ['Ping', '12', ''],
    )
    expect(
      texts(real(KINDS.speedo, 2, 3, 52, { d: { ...KINDS.speedo.d, f: undefined, sub: undefined } }).nodes),
    ).toContain('')
    expect(real(KINDS.bar, 2, 1, 52, { d: { ...KINDS.bar.d, f: undefined } }).id).toBe('wide')
  })
})

describe('collections and media', () => {
  it('scenes: on air and preview marked when items are big; initials when narrow', () => {
    // A design box past the smallest gives roomier items: on air / preview captions appear.
    const big = frameTile(KINDS.scenes, 238, 300, { cell: 52, layout: KINDS.scenes.layouts[0], scale: 1 })
    expect(texts(big.nodes)).toContain('● On air')
    expect(texts(big.nodes)).toContain('Preview')
    expect(texts(real(KINDS.scenes, 1, 4, 52).nodes)).toContain('SS')
    expect(texts(real(KINDS.scenes, 2, 2, 52, { d: { scenes: ['A'], live: 0 } }).nodes)).toEqual(['● On air', 'A'])
  })
  it(`playlists: an even grid; names under covers from ${NAMED_COVER} px`, () => {
    expect(texts(real(KINDS.playlists, 2, 2, 52).nodes)).toEqual([])
    const two = KINDS.playlists.d.slice(0, 2)
    const roomy = frameTile(KINDS.playlists, 238, 260, {
      cell: 52,
      d: two,
      layout: KINDS.playlists.layouts[0],
      scale: 1,
    })
    expect(texts(roomy.nodes)).toContain('Liked Songs')
    expect(real(KINDS.playlists, 4, 8, 52).nodes.some((n) => n.k === 'i' && n.g === 'graphic_eq')).toBe(true)
  })
  it('voice: avatars fill the box; a long channel name gives way', () => {
    const d = { channel: 'A very long voice channel name', members: KINDS.voice.d.members }
    expect(texts(real(KINDS.voice, 2, 2, 52, { d }).nodes)[0]).toBe('')
    expect(real(KINDS.voice, 4, 4, 52).nodes.some((n) => n.k === 'i' && n.g === 'mic_off')).toBe(true)
  })
  it('now playing: a placeholder without a cover, play / pause by state', () => {
    const np = KINDS.nowPlaying
    expect(real(np, 2, 4, 52).nodes.some((n) => n.k === 'i' && n.g === 'music_note')).toBe(true)
    const off = real(np, 4, 1, 52, { d: { ...np.d, cover: true, playing: false } }).nodes
    expect(off.some((n) => n.k === 'i' && n.g === 'music_note')).toBe(false)
    expect(off.some((n) => n.k === 'i' && n.g === 'play_arrow')).toBe(true)
    expect(hits(real(np, 3, 3, 52).nodes)).toEqual(['tap:prev', 'tap:play', 'tap:next'])
  })
  it('lyrics: the sung line in the middle, edges trimmed', () => {
    expect(texts(real(KINDS.lyrics, 2, 2, 74).nodes)[1]).toBe(KINDS.lyrics.d.lines[2])
    expect(texts(real(KINDS.lyrics, 2, 2, 74, { d: { ...KINDS.lyrics.d, at: 0 } }).nodes)[0]).toBe(
      KINDS.lyrics.d.lines[0],
    )
  })
})

describe('faderAt', () => {
  it('reads the finger along the fader: upright bottom → top, flat left → right, clamped', () => {
    const up = { x: 10, y: 100, w: 40, h: 200 }
    expect(faderAt(up, 30, 300)).toBe(0)
    expect(faderAt(up, 30, 150)).toBe(0.75)
    expect(faderAt(up, 30, 50)).toBe(1)
    const flat = { x: 0, y: 0, w: 200, h: 40 }
    expect(faderAt(flat, 50, 20)).toBe(0.25)
    expect(faderAt(flat, -9, 20)).toBe(0)
    expect(faderAt({ x: 0, y: 0, w: 0, h: 0 }, 1, 1)).toBeNull()
  })
})

describe('names', () => {
  it('fitName: whole name, without the brand, last two words, first word, initials', () => {
    expect(fitName('Spotify', 100)).toBe('Spotify')
    expect(fitName('Logitech G733 Gaming Headset', 110, 2)).toBe('G733 Gaming Headset')
    expect(fitName('Voice chat', 40)).toBe('chat')
    expect(fitName('Studio Monitor Pair Left', 60)).toBe('Studio')
    expect(fitName('Extraordinarily Longwinded', 30)).toBe('EL')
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
