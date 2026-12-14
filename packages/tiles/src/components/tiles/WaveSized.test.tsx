import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { WaveTileData } from './WaveTile'
import { type WaveEngineIn, useWaveEngine } from './WaveSized'

// Wave Link on the sizing engine: what each zone sends to the plugin, the mix switch, the sheet on a long press.

const P = { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false }
const S = { id: 's', name: 'Stream Mix', glyph: 'cast', level: 70, muted: false }
const music = {
  id: 'm',
  name: 'Music',
  glyph: 'music_note',
  apps: [],
  mixes: { p: { level: 40, muted: false }, s: { level: 20, muted: false } },
  effects: [],
}
const data = (o: Partial<WaveTileData>): WaveTileData =>
  ({ view: 'mixer', conn: 'ok', mixes: [P, S], channels: [music], outputs: [], step: 5, ...o }) as WaveTileData
const setup = (d: WaveTileData, o: Partial<WaveEngineIn> = {}) => {
  const f = { onInput: vi.fn(), onStep: vi.fn(), setMix: vi.fn(), setPage: vi.fn(), open: vi.fn() }
  const r = renderHook((p: WaveEngineIn) => useWaveEngine(p), {
    initialProps: {
      box: { width: 300, height: 300 },
      cell: 74,
      data: d,
      channels: d.channels,
      mic: d.mic,
      mix: 'p',
      page: 0,
      ...f,
      ...o,
    },
  })
  return { r, ...f }
}

describe('useWaveEngine', () => {
  it('the mixer: a fader sets its channel in the mix (step felt, value held), the icon mutes it, a long press opens it', () => {
    const { r, onInput, onStep, open, setMix, setPage } = setup(data({}))
    const e = r.result.current
    expect(e?.frame.id).toMatch(/cols/)
    act(() => e?.onFader('0', 1))
    expect(onInput).toHaveBeenCalledWith({ set: { target: 'ch:m:p', v: 100 } })
    expect(onStep).toHaveBeenCalledWith(2)
    // the dragged value shows at once; the same value again sends nothing
    expect(r.result.current?.frame.nodes.some((n) => n.k === 't' && n.txt === '100')).toBe(true)
    act(() => r.result.current?.onFader('0', 1))
    expect(onInput).toHaveBeenCalledTimes(1)
    e?.onTap('mute.0')
    expect(onInput).toHaveBeenLastCalledWith({ mute: 'ch:m:p' })
    e?.onHold('mute.0')
    expect(open).toHaveBeenCalledWith('m', 'p')
    e?.onTap('mix')
    expect(setMix).toHaveBeenCalledWith('s')
    e?.onTap('page')
    expect(setPage).toHaveBeenCalledWith(1)
  })
  it('a muted mix: the header unmutes it; a removed channel does nothing', () => {
    const { r, onInput, open } = setup(data({ mixes: [{ ...P, muted: true }], show: ['gone'] }))
    const e = r.result.current
    e?.onTap('mix')
    expect(onInput).toHaveBeenCalledWith({ mute: 'mix:p' })
    e?.onFader('0', 0.5)
    e?.onTap('mute.0')
    e?.onHold('mute.0')
    expect(onInput).toHaveBeenCalledTimes(1)
    expect(open).not.toHaveBeenCalled()
  })
  it('a fader tile: its target; a channel opens on a long press, a mix master does not', () => {
    const ch = setup(data({ view: 'fader', fkind: 'ch', fid: 'm', mix: 's' }))
    act(() => ch.r.result.current?.onFader('v', 0.5))
    expect(ch.onInput).toHaveBeenCalledWith({ set: { target: 'ch:m:s', v: 50 } })
    ch.r.result.current?.onTap('mute')
    expect(ch.onInput).toHaveBeenLastCalledWith({ mute: 'ch:m:s' })
    ch.r.result.current?.onHold('mute')
    expect(ch.open).toHaveBeenCalledWith('m', 's')
    const mx = setup(data({ view: 'fader', fkind: 'mix', fid: 'p' }))
    mx.r.result.current?.onHold('mute')
    mx.r.result.current?.onTap('other')
    expect(mx.open).not.toHaveBeenCalled()
    expect(mx.onInput).not.toHaveBeenCalled()
    expect(setup(data({ view: 'fader', fkind: 'ch', fid: 'gone' })).r.result.current).toBeNull()
  })
  it('a Wave mic: gain in whole dB (not while locked), the balance, mute, lock and effects', () => {
    const mic = {
      name: 'Wave:XLR',
      wave: true,
      muted: false,
      gain: 40,
      db: 75,
      bal: 0,
      lock: false,
      fx: [{ id: 'nr', name: 'Noise removal', on: true }],
    }
    const { r, onInput, onStep } = setup(data({ view: 'mic', mic }), { mic })
    const e = r.result.current
    expect(e?.frame.id).not.toBe('blocked')
    act(() => e?.onFader('gain', 0.5))
    expect(onInput).toHaveBeenLastCalledWith({ set: { target: 'gain', v: (38 * 100) / 75 } })
    act(() => r.result.current?.onFader('mix', 0))
    expect(onInput).toHaveBeenLastCalledWith({ set: { target: 'bal', v: -100 } })
    expect(onStep).toHaveBeenLastCalledWith(2)
    for (const id of ['mute', 'lock', 'fx.0']) e?.onTap(id)
    expect(onInput.mock.calls.slice(-3).map((c) => c[0])).toEqual([{ mute: 'mic' }, { lock: true }, { fx: 'nr' }])
    e?.onHold('mute')
    const locked = setup(data({ view: 'mic', mic: { ...mic, lock: true } }), { mic: { ...mic, lock: true } })
    locked.r.result.current?.onFader('gain', 0.9)
    expect(locked.onInput).not.toHaveBeenCalled()
  })
  it('any other mic: a slider in %; no mic, the output switch or Wave Link closed → the old renderer', () => {
    const mic = { name: 'USB mic', wave: false, muted: false, gain: 30, fx: [] }
    const { r, onInput } = setup(data({ view: 'mic', mic }), { mic })
    act(() => r.result.current?.onFader('v', 0.8))
    expect(onInput).toHaveBeenCalledWith({ set: { target: 'gain', v: 80 } })
    r.result.current?.onHold('mute')
    expect(setup(data({ view: 'mic' }), { mic: null }).r.result.current).toBeNull()
    expect(setup(data({ view: 'outsw' })).r.result.current).toBeNull()
    expect(setup(data({ conn: 'closed' })).r.result.current).toBeNull()
    expect(setup(data({ mixes: [] })).r.result.current).toBeNull()
  })
  it('a dragged value rests back to the plugin’s after a while', () => {
    vi.useFakeTimers()
    const { r } = setup(data({}))
    act(() => r.result.current?.onFader('0', 1))
    act(() => vi.advanceTimersByTime(800))
    expect(r.result.current?.frame.nodes.some((n) => n.k === 't' && n.txt === '100')).toBe(false)
    vi.useRealTimers()
  })
})
