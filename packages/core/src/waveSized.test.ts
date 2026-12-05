import { describe, expect, it } from 'vitest'
import type { FaderTileIn, WaveChannel, WaveMicState, WaveMix } from './waveTiles'
import {
  waveBalAt,
  waveFaderData,
  waveGainAt,
  waveLevelAt,
  waveMicData,
  waveMixerData,
  waveMixShort,
} from './waveSized'

// Wave Link state → sizing-engine data, and fader positions back to Wave Link values.

const P: WaveMix = { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false }
const S: WaveMix = { id: 's', name: 'Stream Mix', glyph: 'cast', level: 70, muted: false }
const ch = (id: string, level: number, o: Partial<WaveChannel> = {}): WaveChannel => ({
  id,
  name: id.toUpperCase(),
  glyph: 'music_note',
  apps: [],
  mixes: { p: { level, muted: false }, s: { level: level / 2, muted: true } },
  effects: [],
  ...o,
})

describe('positions → values', () => {
  it('levels on the step, a balance around the centre, a mic gain on whole dB', () => {
    expect(waveLevelAt(0.63)).toBe(65)
    expect(waveLevelAt(2, 1)).toBe(100)
    expect(waveBalAt(0.5)).toBe(0)
    expect(waveBalAt(0)).toBe(-100)
    expect(waveBalAt(0.9, 10)).toBe(80)
    expect(waveGainAt(32 / 75, 75)).toBeCloseTo((32 * 100) / 75)
    expect(waveGainAt(0.5, 75, 5)).toBeCloseTo((40 * 100) / 75)
    expect(waveMixShort('Stream Mix')).toBe('Stream')
  })
})

describe('the mixer', () => {
  const channels = [ch('a', 40, { uri: 'data:x', meter: [50, 60], hue: 210 }), ch('b', 10)]
  it('each shown channel in the mix, a removed one greyed; what each fader sets', () => {
    const d = waveMixerData({ channels, mixes: [P], mix: P, show: ['a', 'gone', 'b'], page: 2 })
    expect(d.targets).toEqual(['ch:a:p', '', 'ch:b:p'])
    expect(d.channels[0]).toMatchObject({ name: 'A', src: 'data:x', v: 0.4, val: '40', lv: [0.5, 0.6], drag: false })
    expect(d.channels[1]).toMatchObject({ name: 'Removed', g: 'link_off', muted: true })
    expect(d.page).toBe(2)
    expect(d.head).toBeUndefined() // one mix, not muted: no switch
    expect(d.channels[0].hue).toBe(210)
    const plain = waveMixerData({ channels, mixes: [P], mix: P, show: ['a'], page: 0, hues: false })
    expect(plain.channels[0].hue).toBeUndefined()
  })
  it('the mix switch with several mixes; a muted mix greys every fader and says so', () => {
    expect(waveMixerData({ channels, mixes: [P, S], mix: P, show: ['a'], page: 0 }).head).toEqual({
      txt: 'Personal',
      g: 'headphones',
      alert: false,
    })
    const m = waveMixerData({ channels, mixes: [P], mix: { ...P, muted: true }, show: ['a'], page: 0 })
    expect(m.head).toMatchObject({ txt: 'Personal muted', alert: true })
    expect(m.channels[0].muted).toBe(true)
  })
  it('a channel missing from the mix reads 0; a dragged value shows, its fader marked', () => {
    const lone = ch('c', 0, { mixes: {} })
    const d = waveMixerData({
      channels: [...channels, lone],
      mixes: [P],
      mix: P,
      show: ['a', 'c'],
      page: 0,
      drag: { vals: { 'ch:a:p': 90 }, active: 'ch:a:p' },
    })
    expect(d.channels.map((c) => [c.val, c.drag])).toEqual([
      ['90', true],
      ['0', false],
    ])
  })
})

describe('the fader tile', () => {
  const f: FaderTileIn = {
    conn: 'ok',
    kind: 'ch',
    name: 'Music',
    ic: { glyph: 'music_note', uri: 'data:y', bg: 's2', fg: 'on' },
    sub: 'Personal',
    level: 30,
    muted: false,
    target: 'ch:m:p',
    meter: [20, 40],
    hue: 30,
  }
  it('a slider with the channel picture and meters; gone → null; the drag wins', () => {
    expect(waveFaderData(f)).toMatchObject({ name: 'Music', src: 'data:y', v: 0.3, val: '30', lv: [0.2, 0.4] })
    expect(waveFaderData({ ...f, name: undefined })).toBeNull()
    expect(waveFaderData(f)?.hue).toBe(30)
    expect(waveFaderData(f)?.id).toBe('wl.channel')
    expect(waveFaderData({ ...f, kind: 'mix', sub: '' })).toMatchObject({ id: 'wl.mix', sub: undefined })
    expect(waveFaderData({ ...f, kind: 'out' })?.id).toBe('wl.out')
    expect(waveFaderData(f, undefined, false)?.hue).toBeUndefined()
    expect(waveFaderData({ ...f, meter: null }, { vals: { 'ch:m:p': 55 }, active: 'ch:m:p' })).toMatchObject({
      val: '55',
      drag: true,
      lv: undefined,
    })
  })
})

describe('the mic', () => {
  const wave: WaveMicState = {
    name: 'Wave:XLR',
    wave: true,
    muted: false,
    gain: 40,
    db: 75,
    bal: -20,
    lock: true,
    fx: [
      { id: 'nr', name: 'Noise removal', on: true },
      { id: 'c', name: 'Compressor', on: false },
      { id: 'cg', name: 'Clipguard', on: true },
      { id: 'lc', name: 'Low cut', on: false },
      { id: 'x', name: 'Mystery', on: false },
    ],
    meter: [30, 30],
  }
  it('Wave hardware: dB gain, the balance, the lock, effects with glyphs by name', () => {
    const r = waveMicData(wave)
    expect(r.kind).toBe('mic')
    expect(r.d).toMatchObject({ gain: 30, gmax: 75, mix: 0.4, locked: true, lv: [0.3, 0.3] })
    expect(r.kind === 'mic' && r.d.fx.map((x) => x[1])).toEqual([
      'noise_aware',
      'compress',
      'shield',
      'filter_alt',
      'tune',
    ])
  })
  it('the tile can hide the balance and the effects; a muted mic shows no level; the drag wins', () => {
    const r = waveMicData(
      { ...wave, muted: true, bal: undefined, lock: undefined },
      { hide: ['bal', 'fx'], drag: { vals: { gain: 80, bal: 40 }, active: 'gain' } },
    )
    expect(r.d).toMatchObject({ gain: 60, locked: false, lv: undefined, fx: [] })
    expect('mix' in r.d).toBe(false)
    expect(waveMicData({ ...wave, bal: undefined }).d).toMatchObject({ mix: 0.5 })
    expect(waveMicData(wave, { drag: { vals: { bal: 100 }, active: 'bal' } }).d).toMatchObject({ mix: 1 })
  })
  it('any other mic: a slider in %, with the mic glyph', () => {
    const r = waveMicData({ ...wave, wave: false, db: undefined }, { drag: { vals: {}, active: 'gain' } })
    expect(r).toEqual({
      kind: 'slider',
      d: { name: 'Wave:XLR', g: 'mic', gOff: 'mic_off', v: 0.4, val: '40%', muted: false, lv: [0.3, 0.3], drag: true },
    })
  })
})
