import { afterEach, describe, expect, it, vi } from 'vitest'
import { domain } from './graph'
import type { SteamVM } from '../steamLayout'
import { TILE_TEXT } from '../text'
import { frameTile } from '../tileSizing/frame'
import type { WaveVM } from '../waveTiles'
import type { WxVM } from '../weatherTiles'
import {
  actId,
  actOf,
  BAR_TILE,
  BUTTON_TILE,
  GRAPH_TILE,
  LAUNCH_TILE,
  levelFill,
  levelInk,
  levelOf,
  PLAYLIST_TILE,
  playlistNodes,
  queueNodes,
  steamNodes,
  svgFromDataUri,
  VALUE_TILE,
  WAVE_TILE,
  waveNodes,
  wxStateNodes,
} from '.'

// The builders' corners the sweep doesn't reach on its own: hand-made view-models with their optional parts left
// out, and the rarer data shapes.

const json = (x: unknown) => JSON.stringify(x)
afterEach(() => vi.unstubAllGlobals())

describe('widget kit', () => {
  it('levels, their ink and fill', () => {
    expect([levelOf(null, 1, 2), levelOf(5), levelOf(1.5, 1, 2), levelOf(3, 1, 2)]).toEqual([0, 0, 1, 2])
    expect([0, 1, 2].map(levelInk)).toEqual(['var(--on)', 'var(--warn)', 'var(--crit)'])
    expect([0, 1, 2].map(levelFill)).toEqual(['var(--primary)', 'var(--warn)', 'var(--crit)'])
  })
})

describe('widget corners', () => {
  it('value: a percent and a unit-less second row', () => {
    for (const unit of ['%', 'rpm'])
      expect(
        json(frameTile(VALUE_TILE, 163, 163, { cell: 74, d: { label: 'Load', value: 40, unit, history: [1, 4, 2] } })),
      ).toContain('max')
  })

  it('a unit-less bar in one column; a flat-zero graph', () => {
    expect(json(frameTile(BAR_TILE, 74, 252, { cell: 74, d: { label: 'Load', value: 30, unit: '' } }))).toContain('30')
    expect(
      frameTile(GRAPH_TILE, 163, 163, { cell: 74, d: { label: 'Idle', value: 0, history: [0, 0, 0] } }).nodes,
    ).toHaveLength(1)
  })

  it('buttons: a glyph with only a second line, a big picture face and inset art, an empty text face', () => {
    const at = (W: number, H: number, d: object) => json(frameTile(BUTTON_TILE, W, H, { cell: 74, d: d as never }))
    expect(at(163, 163, { d: { icon: 'mic', secondary: 'Only second' } })).toContain('Only second')
    expect(at(163, 163, { d: { imagePad: true, primary: 'Pog' }, image: 'x.png' })).toContain('x.png')
    expect(at(74, 74, { d: { imagePad: true }, image: 'x.png' })).toContain('x.png')
    expect(at(163, 163, { d: { primary: '🦆', secondary: 'Quack' } })).toContain('🦆')
    expect(at(163, 74, { d: { secondary: 'second only' } })).toContain('second only')
    expect(at(74, 74, { d: {} })).toBeTruthy()
    expect(at(163, 74, { d: { icon: 'mic' } })).toContain('mic')
    expect(at(163, 74, { d: { icon: 'mic', secondary: 'only' } })).toContain('only')
    expect(at(163, 163, { d: {}, image: 'x.png', displayName: 'Deck' })).toContain('Deck')
    expect(at(163, 163, { d: {}, image: 'x.svg', svg: '<svg/>' })).toContain('<svg/>')
  })

  it('reads no SVG out of base64 where the platform has no decoder', () => {
    vi.stubGlobal('atob', undefined)
    expect(svgFromDataUri('data:image/svg+xml;base64,PHN2Zy8+')).toBeNull()
  })

  it('actions: no footprint given, a withheld shortcut, a bare tile', () => {
    const at = (d: object) => json(frameTile(LAUNCH_TILE, 163, 163, { cell: 74, d }))
    expect(at({ action: { kind: 'launch', target: 'cs2.exe' } })).toContain(TILE_TEXT.actionKinds.launch)
    expect(at({ action: { kind: 'shortcut', set: true } })).toContain(TILE_TEXT.actionKinds.shortcut)
    expect(at({ action: { kind: 'shortcut', target: 'Ctrl+M' } })).toContain('Ctrl+M')
    expect(at({})).toContain(TILE_TEXT.app)
  })

  it('playlists: a mosaic drawn twice comes from its cache', () => {
    const items = Array.from({ length: 9 }, (_, i) => ({ id: `p${i}`, title: `List ${i}` }))
    const d = { items, mosaic: true }
    expect(json(frameTile(PLAYLIST_TILE, 341, 341, { cell: 74, d }))).toBe(
      json(frameTile(PLAYLIST_TILE, 341, 341, { cell: 74, d })),
    )
    expect(playlistNodes(341, 341, d, TILE_TEXT)).toHaveLength(1)
  })

  it('queue: the song just tapped spins, in the row and in the strip, small and tall', () => {
    const items = [{ title: 'A', artist: 'X' }, { title: 'B' }]
    const now = { title: 'Now' }
    for (const [W, H, cells] of [
      [341, 74, [4, 1]],
      [700, 163, [8, 2]],
      [700, 341, [8, 4]],
    ] as const)
      for (const pending of [0, 1]) {
        const out = json(queueNodes(W, H, { items, now, pending, playing: true }, TILE_TEXT, [...cells]))
        // One cell high, only the next song shows: only it can spin.
        expect(out.includes('spinner'), `${W}×${H} ${pending}`).toBe(H > 74 || pending === 0)
      }
  })
})

describe('plugin view-models with their optional parts left out', () => {
  it('steam: defaults for every part a view-model may leave out', () => {
    const face = { name: 'Mika', init: 'M', ring: 'none', subTone: 'onVar' as const, dim: false }
    const vm: SteamVM = {
      surface: 's1',
      tap: null,
      text: { logo: 'Hollow Reach', title: 'T', footL: 'left' },
      avatars: { faces: [face], z: 0 },
      faces: { list: [{ ...face, sub: undefined }], cols: 2, z: 40, fs: 12, sub: true },
      rows: { list: [{ title: 'Row', sub: '', subTone: 'onVar', dim: true }], h: 0, z: 0 },
      icons: { list: [{ glyph: 'bolt', bg: 's2', fg: 'on' }], z: 30, fs: 0 },
      center: {
        dir: 'row',
        gap: 4,
        z: 40,
        bg: 's2',
        fg: 'on',
        iconFs: 18,
        labelFs: 13,
        subTone: 'onVar',
        start: true,
        label: 'L',
      },
    }
    const bx = {
      l: 8,
      t: 8,
      r: 8,
      b: 8,
      dir: 'column' as const,
      justify: 'flex-end' as const,
      align: 'stretch' as const,
      gap: 4,
      tone: 'on' as const,
      center: true,
      grow: true,
      auto: true,
    }
    const full: SteamVM = {
      ...vm,
      surface: 'pc',
      box: bx,
      rows: {
        list: [
          { title: 'Row', sub: 's', subTone: 'onVar', dim: false, face: { ...face, id: 'f1' } },
          { title: 'Other', sub: '', subTone: 'onVar', dim: false, face },
        ],
        h: 30,
        z: 24,
      },
      center: { ...(vm.center as NonNullable<SteamVM['center']>), face, start: false },
    }
    const drawn = json(steamNodes(220, 220, full, [2, 2]))
    expect(drawn).toContain('Hollow Reach')
    expect(drawn).toContain('tap:friend:f1')
    expect(
      json(
        steamNodes(
          220,
          220,
          {
            ...full,
            surface: 's1',
            box: { ...bx, align: 'center', auto: false, grow: false, center: false },
            text: { title: 'x', titleFs: 20 },
          },
          [2, 2],
        ),
      ),
    ).toContain('x')
    const out = json(steamNodes(220, 220, { ...vm, box: bx }, [2, 2]))
    expect(out).toContain('left')
    expect(out).toContain('sports_esports')
    expect(
      json(steamNodes(220, 220, { ...vm, box: bx, text: { footR: 'right' }, icons: undefined }, [2, 2])),
    ).toContain('right')
    expect(json(steamNodes(220, 220, { surface: 's1', tap: null, text: {} }, [2, 2]))).toBeTruthy()
    const bare = { ...(vm.center as NonNullable<SteamVM['center']>), label: undefined, icon: 'bolt' }
    expect(json(steamNodes(220, 220, { surface: 's1', tap: null, center: bare }, [2, 2]))).toContain('bolt')
  })

  it('wave link: tap ids round-trip; an item it doesn’t know draws nothing', () => {
    expect(actOf(actId({ verb: 'set', id: 'ch:mic:p', n: 2 }))).toEqual({ verb: 'set', id: 'ch:mic:p', n: 2 })
    expect(actOf(actId({ verb: 'page' }))).toEqual({ verb: 'page' })
    expect(actOf('tap:x')).toBeNull()
    expect(actOf('act:')).toBeNull()
    const vm = {
      pad: [4, 4, 4, 4],
      gap: 4,
      groups: [{ stacks: [{ items: [{ k: 'unknown' }] }] }],
    } as unknown as WaveVM
    expect(waveNodes(163, 163, vm, TILE_TEXT)).toHaveLength(1)
  })

  it('wave link: every token, every icon-only control named, a whole-tile button, its tint', () => {
    const ic = (bg: string, fg: string) => ({ glyph: 'tune', bg, fg })
    const items = [
      ...['mute', 'unmuteMix', 'lock', 'page', 'open', 'fx'].map((verb) => ({
        k: 'ic',
        z: 30,
        ic: ic('light', 'none'),
        act: { verb },
      })),
      { k: 'ic', z: 30, ic: ic('s2', 'pc'), act: { verb: 'mute', id: 'mic' } },
      { k: 'ic', z: 30, ic: ic('none', 'light'), act: { verb: 'page', n: 2 } },
      { k: 'tx', txt: 'left', fs: 12, fw: 500, tone: 'on', ta: 'left' },
      { k: 'tx', txt: 'mid', fs: 12, fw: 700, tone: 'light', mono: true },
    ]
    const vm = { pad: [4, 4, 4, 4], gap: 4, fg: 'light', groups: [{ stacks: [{ items }] }] } as unknown as WaveVM
    const out = json(waveNodes(163, 163, vm, TILE_TEXT))
    for (const w of [
      TILE_TEXT.muteMic,
      TILE_TEXT.mute,
      TILE_TEXT.unmuteMix,
      TILE_TEXT.lockGain,
      TILE_TEXT.pageN(1),
      TILE_TEXT.pageN(3),
      TILE_TEXT.details,
    ])
      expect(out).toContain(w)
    for (const bg of ['s2', 'pc', undefined])
      for (const tap of [{ verb: 'main', id: 'hp' }, undefined])
        expect(
          frameTile(WAVE_TILE, 163, 74, { cell: 74, d: { vm: { ...vm, bg, tap } as WaveVM } }).nodes.length,
        ).toBeGreaterThan(0)
    const msg = { ...vm, msg: { glyph: 'sync', title: 'Connecting', sub: '' } } as WaveVM
    expect(json(frameTile(WAVE_TILE, 163, 74, { cell: 74, d: { vm: msg } }))).toContain('Connecting')
  })

  it('weather: a view-model with neither a message nor a skeleton draws nothing', () => {
    expect(wxStateNodes(163, 163, {} as WxVM)).toEqual([])
  })
})

describe('dictionary phrases', () => {
  it('who is speaking: you, one, two, many', () => {
    expect(TILE_TEXT.speaking(['You'], true)).toBe('You are speaking')
    expect(TILE_TEXT.speaking(['Kira'], false)).toBe('Kira is speaking')
    expect(TILE_TEXT.speaking(['Kira', 'Milo'], false)).toBe('Kira and Milo are speaking')
    expect(TILE_TEXT.speaking(['A', 'B', 'C'], false)).toBe('3 are speaking')
  })
})

describe('graph domain', () => {
  it('leaves headroom outward on both sides, whatever the sign of the readings', () => {
    const inside = (data: number[]) => {
      const [lo, hi] = domain(data)
      expect(lo).toBeLessThan(Math.min(...data))
      expect(hi).toBeGreaterThan(Math.max(...data))
    }
    inside([-10, -5]) // a winter temperature
    inside([-5, 5]) // crossing zero
    inside([3, 8])
    expect(domain([3, 8])).toEqual([3 * 0.85, 8 * 1.15]) // positive readings as before
  })
})
