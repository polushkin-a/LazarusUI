import { describe, expect, it } from 'vitest'
import {
  faderTileIn,
  mixerPerPage,
  type WaveChannel,
  type WaveMicState,
  type WaveMix,
  type WaveOutput,
  type WaveVM,
  type WvItem,
  waveFaderTile,
  waveMicTile,
  waveMixer,
  waveOutSwitch,
} from './waveTiles'

const MIXES: WaveMix[] = [
  { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false },
  { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: false },
]
const ch = (id: string, name: string, p: number, s: number, o: Partial<WaveChannel> = {}): WaveChannel => ({
  id,
  name,
  glyph: 'tune',
  apps: [],
  mixes: { p: { level: p, muted: false }, s: { level: s, muted: false } },
  effects: [],
  ...o,
})
const CHS: WaveChannel[] = [
  ch('sys', 'System', 80, 40),
  ch('mic', 'Wave:XLR', 70, 85),
  ch('game', 'Game', 65, 55, { uri: 'data:image/png;base64,AA', app: true }),
  ch('music', 'Music', 30, 20, { meter: [52, 44] }),
  ch('web', 'Browser', 50, 0),
  ch('chat', 'Voice chat', 90, 60),
]
const OUTS: WaveOutput[] = [
  { id: 'hp', name: 'Headphones', glyph: 'headphones', level: 72, muted: false, mixId: 'p' },
  { id: 'spk', name: 'Speakers', glyph: 'speaker', level: 40, muted: false, mixId: 'p' },
  { id: 'obs', name: 'Stream (OBS)', glyph: 'cable', level: 100, muted: false, mixId: 's' },
  { id: 'pods', name: 'AirPods Pro', glyph: 'earbuds', level: 60, muted: false, mixId: 'x', gone: true },
]
const box = (w: number, h: number) => ({ w, h, width: 74 * w + 16 * (w - 1) })
const ids = CHS.map((c) => c.id)
const mixer = (w: number, h: number, o: Partial<Parameters<typeof waveMixer>[1]> = {}) =>
  waveMixer(box(w, h), { conn: 'ok', mixes: MIXES, mix: 'p', channels: CHS, show: ids, page: 0, ...o })
/** Every item in a tile, flattened. */
const items = (v: WaveVM): WvItem[] => v.groups.flatMap((g) => g.stacks.flatMap((s) => s.items))
const kinds = (v: WaveVM) => items(v).map((i) => i.k)

describe('waveMixer', () => {
  it('fits columns by width: six on 4×4, paged elsewhere', () => {
    expect(mixerPerPage(344)).toBe(6)
    expect(mixerPerPage(344, true)).toBe(5)
    const big = mixer(4, 4)
    expect(big.groups[1].stacks).toHaveLength(6)
    expect(kinds(big).filter((k) => k === 'dots')).toHaveLength(0)
    const two = mixer(2, 2, { page: 1 })
    expect(two.groups[1].stacks).toHaveLength(2)
    const counter = items(two).find((i) => i.k === 'btn' && i.txt === '2 / 3')
    expect(counter).toMatchObject({ act: { verb: 'page', n: 2 } })
    expect(items(mixer(2, 2, { page: 9 })).some((i) => i.k === 'btn' && i.txt === '3 / 3')).toBe(true)
    expect(items(mixer(4, 2, { meters: true }))).toContainEqual({ k: 'dots', n: 2, at: 0 })
    expect(mixer(4, 4, { show: [] }).groups[1].stacks).toEqual([])
    // a wide tile (the PC preview): columns stop at 64 px and the rest becomes the gaps — no empty end
    const wide = waveMixer(
      { w: 4, h: 4, width: 500 },
      { conn: 'ok', mixes: MIXES, mix: 'p', channels: CHS, show: ids, page: 0 },
    )
    expect(wide.groups[1].stacks.map((s) => s.w)).toEqual([64, 64, 64, 64, 64, 64])
    expect(wide.groups[1].gap).toBe(18) // (476 − 6×64) / 5
    expect(mixer(4, 4).groups[1].gap).toBe(6)
    expect(mixer(4, 4).groups[1].stacks[0].w).toBe(48) // the phone's 4×4: six still fit
    expect(mixer(4, 4, { meters: true, show: ['sys'] }).groups[1]).toMatchObject({ gap: 0, stacks: [{ w: 70 }] })
  })

  it('tall columns: icon (opens the sheet), name, fader, value, mute', () => {
    const col = mixer(4, 4).groups[1].stacks[3]
    expect(col.items.map((i) => i.k)).toEqual(['ic', 'tx', 'f', 'tx', 'btn'])
    expect(col.items[0]).toMatchObject({ act: { verb: 'open', id: 'music' } })
    expect(col.items[2]).toMatchObject({ target: 'ch:music:p', fd: { v: 30, dir: 'v', ticks: 'all', meter: null } })
    expect(col.items[4]).toMatchObject({ act: { verb: 'mute', id: 'ch:music:p' }, bg: 's2' })
    expect(mixer(4, 4, { meters: true }).groups[1].stacks[3].items[2]).toMatchObject({ fd: { meter: [52, 44] } })
    expect(mixer(4, 4, { meters: true }).groups[1].stacks[0].items[2]).toMatchObject({ fd: { meter: [0, 0] } })
    expect(mixer(3, 4).groups[1].stacks).toHaveLength(4)
  })

  it('two-row tiles: the icon and value share a pill above a full-height fader', () => {
    const col = mixer(4, 2).groups[1].stacks[2]
    expect(col.items.map((i) => i.k)).toEqual(['pill', 'f'])
    expect(col.items[0]).toMatchObject({ value: '65', iz: 20, ic: { uri: 'data:image/png;base64,AA', bg: 'none' } })
    expect(mixer(2, 4).groups[1].stacks[0].items[0].k).toBe('ic')
    // a built-in Wave Link picture (not an app's icon) sits on --s2
    const pic = mixer(4, 4, { channels: CHS.map((c) => (c.id === 'sys' ? { ...c, uri: 'data:x' } : c)) })
    expect(pic.groups[1].stacks[0].items[0]).toMatchObject({ ic: { uri: 'data:x', bg: 's2' } })
    expect(mixer(2, 2).groups[1].stacks[0].items[0]).toMatchObject({ k: 'pill', iz: 24 })
  })

  it('switches mixes: segments from 3 columns, a cycling chip below; one mix, no switch', () => {
    expect(items(mixer(4, 2))[0]).toMatchObject({
      k: 'seg',
      opts: [
        { label: 'Personal', on: true },
        { label: 'Stream', on: false, act: { verb: 'mix', id: 's' } },
      ],
    })
    expect(items(mixer(2, 2, { mix: 's' }))[0]).toMatchObject({
      k: 'btn',
      txt: 'Stream',
      act: { verb: 'mix', id: 'p' },
    })
    expect(items(mixer(4, 2, { mixes: [MIXES[0]] }))[0]).toMatchObject({ k: 'btn', txt: 'Personal', act: undefined })
    expect(mixer(4, 2, { mix: 'gone' }).groups[1].stacks[0].items[1]).toMatchObject({ target: 'ch:sys:p' })
  })

  it('a muted channel, a muted mix (banner), a removed channel', () => {
    const muted = CHS.map((c) => (c.id === 'web' ? { ...c, mixes: { ...c.mixes, s: { level: 0, muted: true } } } : c))
    const web = mixer(4, 4, { channels: muted, mix: 's' }).groups[1].stacks[4]
    expect(web.items[2]).toMatchObject({ fd: { muted: true, badge: true } })
    expect(web.items[3]).toMatchObject({ tone: 'onVar' })
    expect(web.items[4]).toMatchObject({ bg: 'crit' })
    expect(mixer(4, 2, { channels: muted, mix: 's' }).groups[1].stacks[4].items[0]).toMatchObject({ muted: true })
    const mm = mixer(4, 4, { mixes: [MIXES[0], { ...MIXES[1], muted: true }], mix: 's' })
    expect(mm.ban).toEqual({ txt: 'Stream muted', act: { verb: 'unmuteMix', id: 's' } })
    expect(mm.groups[1].stacks[0]).toMatchObject({ op: 0.4 })
    expect(mm.groups[1].stacks[0].items[2]).toMatchObject({ fd: { muted: true, badge: false } })
    expect(mixer(4, 2, { mixes: [{ ...MIXES[0], muted: true }] }).groups[1].stacks[0].op).toBe(0.4)
    const gone = mixer(4, 4, { show: ['sys', 'old'] }).groups[1].stacks[1]
    expect(gone.items).toMatchObject([
      { k: 'ic', z: 32 },
      { k: 'gone', txt: 'Removed in Wave Link' },
    ])
    expect(mixer(4, 2, { show: ['old'] }).groups[1].stacks[0].items).toMatchObject([{ z: 26 }, { txt: 'Removed' }])
    const noMixes = CHS.map((c) => ({ ...c, mixes: {} }))
    expect(mixer(4, 4, { channels: noMixes }).groups[1].stacks[0].items[2]).toMatchObject({ fd: { v: 0 } })
  })

  it('closed / connecting / no mixes are calm messages', () => {
    expect(mixer(4, 2, { conn: 'closed' }).msg).toEqual({
      glyph: 'tune',
      title: 'Wave Link is closed',
      sub: 'Open it on the PC to use the mixer',
    })
    expect(mixer(2, 2, { conn: 'closed' }).msg).toEqual({ glyph: 'tune', title: 'Wave Link closed', sub: '' })
    expect(mixer(2, 2, { conn: 'connecting' }).msg?.sub).toBe('')
    expect(mixer(4, 4, { conn: 'connecting' }).msg?.sub).toBe('Looking for Wave Link on the PC')
    expect(mixer(4, 4, { mixes: [] }).msg?.title).toBe('No mixes')
  })
})

describe('waveFaderTile', () => {
  const s = { conn: 'ok' as const, channels: CHS, mixes: MIXES, outputs: OUTS, step: 5 }
  const tile = (w: number, h: number, inp = faderTileIn('ch', 'music', 'p', s)) => waveFaderTile(box(w, h), inp)

  it('builds its input for a channel, a mix, an output — and the missing ones', () => {
    expect(faderTileIn('ch', 'music', 'p', s)).toMatchObject({
      name: 'Music',
      sub: 'Personal',
      level: 30,
      target: 'ch:music:p',
      meter: null,
    })
    expect(faderTileIn('ch', 'music', 'all', { ...s, meters: true })).toMatchObject({
      sub: 'All mixes',
      level: 30,
      muted: false,
      meter: [52, 44],
    })
    expect(faderTileIn('ch', 'game', 'p', { ...s, meters: true }).meter).toEqual([0, 0])
    // the channel's own level, sent as `mixes.all`, wins for "All mixes" — mute included
    const own = CHS.map((c) =>
      c.id === 'music' ? { ...c, mixes: { ...c.mixes, all: { level: 40, muted: true } } } : c,
    )
    expect(faderTileIn('ch', 'music', 'all', { ...s, channels: own })).toMatchObject({ level: 40, muted: true })
    expect(faderTileIn('ch', 'music', 'gone', s)).toMatchObject({ sub: '', level: 0 })
    expect(faderTileIn('ch', 'nope', 'p', s)).toMatchObject({ name: undefined, ic: { glyph: 'tune' } })
    expect(faderTileIn('ch', 'music', 'all', { ...s, mixes: [] }).level).toBe(0)
    expect(faderTileIn('mix', 's', '', s)).toMatchObject({
      name: 'Stream Mix',
      sub: 'Mix master',
      level: 65,
      target: 'mix:s',
      ic: { bg: 'pc' },
    })
    expect(faderTileIn('mix', 'nope', '', s)).toMatchObject({ name: undefined, level: 0, muted: false })
    expect(faderTileIn('out', 'hp', '', s)).toMatchObject({
      name: 'Headphones',
      sub: 'Personal',
      level: 72,
      target: 'out:hp',
    })
    expect(faderTileIn('out', 'pods', '', s)).toMatchObject({ name: undefined, sub: 'Output' })
    expect(faderTileIn('out', 'nope', '', s)).toMatchObject({ name: undefined, level: 0, ic: { glyph: 'headphones' } })
  })

  it('vertical: 1×2 is a pill over the fader; 1×3+ adds icon, name, mix, value and mute', () => {
    expect(kinds(tile(1, 2))).toEqual(['pill', 'f'])
    expect(kinds(tile(1, 3))).toEqual(['ic', 'tx', 'tx', 'f', 'tx', 'btn'])
    expect(items(tile(1, 3))[3]).toMatchObject({ fd: { ticks: 'major', dir: 'v' } })
    expect(items(tile(1, 4))[3]).toMatchObject({ fd: { ticks: 'all' } })
  })

  it('horizontal: 2×1 value-mute button, 3×1 adds the icon, 4×1 value and mute apart', () => {
    expect(kinds(tile(2, 1))).toEqual(['tl', 'f', 'btn'])
    expect(items(tile(2, 1))[2]).toMatchObject({ txt: '30', glyph: undefined, bg: 's2' })
    expect(kinds(tile(3, 1))).toEqual(['ic', 'tl', 'f', 'btn'])
    expect(kinds(tile(4, 1))).toEqual(['ic', 'tl', 'f', 'tx', 'btn'])
    const muted = { ...faderTileIn('ch', 'music', 'p', s), muted: true }
    expect(items(tile(2, 1, muted))[2]).toMatchObject({ txt: undefined, glyph: 'volume_off', bg: 'crit' })
    expect(items(tile(4, 1, muted))[3]).toMatchObject({ tone: 'onVar' })
  })

  it('2×2: icon, name, mute; the big value; a fader across', () => {
    expect(kinds(tile(2, 2))).toEqual(['ic', 'tt', 'btn', 'tx', 'tx', 'f'])
    const noStep = { ...faderTileIn('ch', 'music', 'p', s), step: undefined }
    expect(items(tile(2, 2, noStep))[5]).toMatchObject({ fd: { step: 5 } })
  })

  it('removed / unplugged / closed / connecting', () => {
    expect(tile(1, 2, faderTileIn('ch', 'nope', 'p', s)).msg).toEqual({ glyph: 'link_off', title: 'Removed', sub: '' })
    expect(tile(2, 2, faderTileIn('ch', 'nope', 'p', s)).msg).toEqual({
      glyph: 'link_off',
      title: 'Channel removed',
      sub: 'Pick another in tile settings',
    })
    expect(tile(2, 2, faderTileIn('out', 'pods', '', s)).msg?.title).toBe('Device unplugged')
    expect(tile(2, 1, { ...faderTileIn('ch', 'music', 'p', s), conn: 'closed' }).msg?.title).toBe('Closed')
    expect(tile(2, 2, { ...faderTileIn('ch', 'music', 'p', s), conn: 'closed' }).msg?.title).toBe('Wave Link is closed')
    expect(tile(2, 2, { ...faderTileIn('ch', 'music', 'p', s), conn: 'connecting' }).msg?.title).toBe('Connecting…')
  })
})

describe('waveMicTile', () => {
  const MIC: WaveMicState = {
    name: 'Wave:XLR',
    wave: true,
    muted: false,
    gain: 62,
    gainText: '+46 dB',
    bal: -20,
    lock: false,
    fx: [
      { id: 'clip', name: 'Clipguard', on: true },
      { id: 'low', name: 'Low cut', on: false },
    ],
    meter: [66, 60],
  }
  const mic = (w: number, h: number, m: Partial<WaveMicState> = {}, o = {}) =>
    waveMicTile(box(w, h), 'ok', { ...MIC, ...m }, o)

  it('1×1 is one big mute button, crit when muted', () => {
    expect(mic(1, 1)).toMatchObject({ bg: 's1', tap: { verb: 'mute', id: 'mic' } })
    expect(mic(1, 1, { muted: true })).toMatchObject({ bg: 'crit', fg: 'onStatus' })
    expect(items(mic(1, 1, { muted: true }))[1]).toMatchObject({ txt: 'Muted' })
  })

  it('2×1, 1×3, 2×2, 2×4: mute + gain, then balance, lock and effects', () => {
    expect(kinds(mic(2, 1))).toEqual(['btn', 'tl', 'f'])
    expect(items(mic(2, 1))[2]).toMatchObject({ target: 'gain', fd: { chipT: '+46 dB', badge: false } })
    expect(kinds(mic(1, 3))).toEqual(['btn', 'tx', 'f', 'tx', 'btn'])
    expect(kinds(mic(2, 2))).toEqual(['btn', 'tt', 'btn', 'tl', 'f', 'tl', 'f'])
    expect(items(mic(2, 2))[6]).toMatchObject({ target: 'bal', fd: { bal: -20 } })
    expect(items(mic(2, 2, { muted: true }))[1]).toMatchObject({ t2: 'Muted', tone2: 'crit' })
    const tall = mic(2, 4, {}, { meters: true })
    expect(kinds(tall)).toEqual(['tt', 'btn', 'btn', 'tx', 'f', 'tx', 'tx', 'f', 'tx', 'btn', 'btn'])
    expect(items(tall)[4]).toMatchObject({ fd: { meter: [66, 60] } })
    expect(items(mic(2, 4, { muted: true }, { meters: true }))[4]).toMatchObject({ fd: { meter: [0, 0] } })
    expect(items(tall)[9]).toMatchObject({ txt: 'Clipguard', bg: 'pc', act: { verb: 'fx', id: 'clip' } })
    expect(items(tall)[10]).toMatchObject({ txt: 'Low cut', bg: 's2' })
    expect(items(mic(2, 4, { bal: 0 }))[8]).toMatchObject({ txt: 'Centre' })
    expect(items(mic(2, 4, { bal: 30 }))[8]).toMatchObject({ txt: 'PC +30' })
    expect(items(mic(2, 4, { bal: undefined }))[8]).toMatchObject({ txt: 'Centre' })
  })

  it('gain lock locks the gain fader', () => {
    expect(items(mic(2, 2, { lock: true }))[2]).toMatchObject({ glyph: 'lock', bg: 'pc', act: { verb: 'lock' } })
    expect(items(mic(2, 2, { lock: true }))[4]).toMatchObject({ locked: true })
  })

  it('a non-Wave mic keeps the layout and says what it lacks', () => {
    const plain = { wave: false, gainText: undefined, gain: 48 }
    expect(items(mic(2, 2, plain))[5]).toMatchObject({ k: 'tx', txt: 'Mic/PC mix · not supported by this device' })
    expect(items(mic(2, 2, plain))[2]).toMatchObject({ op: 0.45, act: undefined, fg: 'onVar' })
    expect(items(mic(2, 4, plain))[0]).toMatchObject({ t2: 'Standard mic' })
    expect(items(mic(2, 4, plain))[7]).toMatchObject({ k: 'gone' })
    expect(items(mic(2, 4, plain))[8]).toMatchObject({ op: 0.45, act: undefined })
    expect(items(mic(2, 1, plain))[1]).toMatchObject({ t2: '48 %' })
  })

  it('closed / connecting / no mic', () => {
    expect(waveMicTile(box(1, 1), 'closed', MIC).msg?.title).toBe('Wave Link closed')
    expect(waveMicTile(box(1, 1), 'connecting', MIC).msg?.title).toBe('Connecting…')
    expect(waveMicTile(box(1, 1), 'ok', null).msg).toEqual({ glyph: 'mic_off', title: 'No mic', sub: '' })
    expect(waveMicTile(box(2, 2), 'ok', null).msg).toEqual({
      glyph: 'mic_off',
      title: 'No microphone',
      sub: 'Connect one in Wave Link',
    })
  })
})

describe('waveOutSwitch', () => {
  const sw = (w: number, h: number, o: Partial<Parameters<typeof waveOutSwitch>[2]> = {}) =>
    waveOutSwitch(box(w, h), 'ok', { outputs: OUTS, mixes: MIXES, main: 'hp', pick: ['hp', 'spk'], ...o })

  it('1×1 / 2×1 show the main output and step through the offered ones (two = A ↔ B)', () => {
    expect(sw(1, 1)).toMatchObject({ tap: { verb: 'main', id: 'spk' } })
    expect(items(sw(1, 1))[2]).toMatchObject({ txt: 'A → B', mono: true })
    expect(items(sw(1, 1, { main: 'spk' }))[2]).toMatchObject({ txt: 'B → A' })
    expect(sw(1, 1, { main: 'spk' }).tap).toEqual({ verb: 'main', id: 'hp' })
    expect(items(sw(2, 1))[1]).toMatchObject({ t1: 'Headphones', t2: 'A · next Speakers' })
    // three offered: 1 → 2 → 3 → 1
    const three = { pick: ['hp', 'spk', 'obs'], main: 'obs' }
    expect(sw(1, 1, three).tap).toEqual({ verb: 'main', id: 'hp' })
    expect(items(sw(1, 1, three))[2]).toMatchObject({ txt: '3 → 1' })
    expect(items(sw(2, 1, three))[1]).toMatchObject({ t2: 'next Headphones' })
    // nothing picked = every output; the main isn't offered → the tap goes to the first offered
    expect(sw(2, 1, { pick: undefined }).tap).toEqual({ verb: 'main', id: 'spk' })
    expect(sw(1, 1, { pick: ['spk', 'obs'] }).tap).toEqual({ verb: 'main', id: 'spk' })
    expect(items(sw(1, 1, { pick: ['spk', 'obs'] }))[2]).toMatchObject({ txt: '→ 1' })
    expect(items(sw(2, 1, { pick: ['spk', 'obs'] }))[1]).toMatchObject({ t2: 'next Speakers' })
    expect(sw(2, 1, { main: 'nope' }).tap).toEqual({ verb: 'main', id: 'spk' }) // main unknown → the first
    expect(sw(2, 1, { pick: ['gone-id'] }).tap).toEqual({ verb: 'main', id: 'spk' }) // a picked id Wave Link lost
  })

  it('next unplugged: tap does nothing; only one output', () => {
    expect(sw(2, 1, { pick: ['hp', 'pods'] })).toMatchObject({ tap: undefined })
    expect(items(sw(2, 1, { pick: ['hp', 'pods'] }))[1]).toMatchObject({ t2: 'AirPods Pro unplugged', tone2: 'warn' })
    expect(items(sw(1, 1, { pick: ['hp', 'pods'] }))[2]).toMatchObject({ txt: 'B unplugged', tone: 'warn' })
    expect(items(sw(1, 1, { pick: ['hp', 'spk', 'pods'], main: 'spk' }))[2]).toMatchObject({ txt: 'Next unplugged' })
    const one = { outputs: [OUTS[0]], pick: undefined }
    expect(items(sw(2, 1, one))[1]).toMatchObject({ t2: 'Only output', tone2: 'onVar' })
    expect(items(sw(1, 1, one))[2]).toMatchObject({ txt: 'Only', tone: 'onVar' })
    expect(sw(1, 1, one).tap).toBeUndefined()
    expect(sw(2, 2, one).groups[1].stacks[0].items[0]).toMatchObject({ txt: 'Only one output in Wave Link' })
    expect(sw(2, 2, { pick: ['hp'] }).groups[1].stacks[0].items[0]).toMatchObject({
      txt: 'The only output this tile offers',
    })
  })

  it('2×2 lists outputs (main filled, unplugged dimmed); 4×2 two per row; picked ones in their order', () => {
    expect(sw(2, 2, { pick: ['obs', 'hp'] }).groups.map((g) => g.stacks[0].items[1])).toMatchObject([
      { t1: 'Stream (OBS)' },
      { t1: 'Headphones' },
    ])
    const l = sw(2, 2, { pick: undefined })
    expect(l.groups).toHaveLength(3)
    expect(l.groups[0].stacks[0]).toMatchObject({ bg: 'pc', act: undefined })
    expect(l.groups[1].stacks[0]).toMatchObject({ bg: 's2', act: { verb: 'main', id: 'spk' } })
    const wide = sw(4, 2, { pick: [] })
    expect(wide.groups.map((g) => g.stacks.length)).toEqual([2, 2])
    expect(wide.groups[1].stacks[1]).toMatchObject({ op: 0.45, act: undefined })
    expect(wide.groups[1].stacks[1].items[1]).toMatchObject({ t2: 'Unplugged', tone2: 'warn' })
    expect(wide.groups[1].stacks[0].items[1]).toMatchObject({ t2: 'Stream Mix' })
    expect(
      sw(4, 2, { pick: [], outputs: [OUTS[0], { ...OUTS[1], mixId: 'zz' }] }).groups[0].stacks[1].items[1],
    ).toMatchObject({
      t2: 'No mix',
    })
  })

  it('closed / connecting / nothing to list', () => {
    expect(waveOutSwitch(box(2, 2), 'closed', { outputs: OUTS, mixes: MIXES, main: 'hp' }).msg?.title).toBe(
      'Wave Link closed',
    )
    expect(waveOutSwitch(box(2, 2), 'connecting', { outputs: OUTS, mixes: MIXES, main: 'hp' }).msg?.title).toBe(
      'Connecting…',
    )
    expect(waveOutSwitch(box(2, 2), 'ok', { outputs: [], mixes: MIXES, main: 'hp' }).msg?.title).toBe('No outputs')
  })
})
