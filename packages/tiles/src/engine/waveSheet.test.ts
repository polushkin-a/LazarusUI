import { describe, expect, it } from 'vitest'
import { waveSheet } from './waveSheet'
import type { WaveChannel, WaveMix } from './waveTiles'

const MIXES: WaveMix[] = [
  { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false },
  { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: false },
]
const CH: WaveChannel = {
  id: 'music',
  name: 'Music',
  glyph: 'music_note',
  apps: ['Spotify', 'Chrome'],
  mixes: { p: { level: 52, muted: false }, s: { level: 20, muted: true }, all: { level: 60, muted: false } },
  effects: [{ id: 'eq', name: 'EQ', on: true }],
  meter: [40, 30],
}

describe('waveSheet', () => {
  it('drives the picked mix: value, status, presets, target', () => {
    const s = waveSheet(CH, MIXES, 'p')
    expect(s).toMatchObject({ name: 'Music', apps: 'Spotify · Chrome', v: 52, mixName: 'Personal Mix' })
    expect(s).toMatchObject({ stT: 'Step 5 %', stTone: 'onVar', target: 'ch:music:p', app: false, meter: null })
    expect(s.presets.map((p) => p.on)).toEqual([false, false, false, false, false])
    expect(waveSheet(CH, MIXES, 'all')).toMatchObject({ v: 60, mixName: 'All mixes', target: 'ch:music:all' })
  })

  it('status: muted keeps the position; 0 is silent, 100 full; the step follows the tile', () => {
    expect(waveSheet(CH, MIXES, 's')).toMatchObject({
      v: 20,
      muted: true,
      stT: 'Muted · position kept',
      stTone: 'crit',
    })
    const at = (level: number) => waveSheet({ ...CH, mixes: { p: { level, muted: false } } }, MIXES, 'p', { step: 2 })
    expect(at(0)).toMatchObject({ stT: 'Silent', stTone: 'onVar' })
    expect(at(100)).toMatchObject({ stT: 'Full level', stTone: 'on' })
    expect(at(100).presets[4]).toEqual({ v: 100, on: true })
    expect(at(30).stT).toBe('Step 2 %')
  })

  it('a row per mix with its own level / mute; a mix the channel misses reads 0', () => {
    const rows = waveSheet(CH, MIXES, 'p').rows
    expect(rows[0]).toMatchObject({ id: 'p', on: true, vt: '52 %', target: 'ch:music:p' })
    expect(rows[1]).toMatchObject({ id: 's', on: false, vt: 'muted', muted: true })
    const bare = waveSheet({ ...CH, mixes: {}, apps: [], effects: [] }, MIXES, 'x')
    expect(bare).toMatchObject({ v: 0, mixName: '', apps: 'No apps routed here', fx: [] })
    expect(bare.rows[0]).toMatchObject({ v: 0, vt: '0 %' })
  })

  it('meters: the channel meter when on, flat while muted, [0,0] before the first reading', () => {
    expect(waveSheet(CH, MIXES, 'p', { meters: true }).meter).toEqual([40, 30])
    expect(waveSheet(CH, MIXES, 's', { meters: true }).meter).toEqual([0, 0])
    expect(waveSheet({ ...CH, meter: undefined }, MIXES, 'p', { meters: true }).meter).toEqual([0, 0])
  })
})
