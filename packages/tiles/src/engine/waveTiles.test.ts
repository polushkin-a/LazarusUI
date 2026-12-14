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
  it('compact columns on a tall tile; a tall head as the icon or the name only', () => {
    const col = (v: WaveVM) => v.groups[1].stacks[0].items.map((i) => i.k)
    expect(col(mixer(4, 4))).toEqual(['ic', 'tx', 'f', 'tx', 'btn'])
    expect(col(mixer(4, 4, { compact: true }))).toEqual(['pill', 'f'])
    expect(col(mixer(4, 4, { label: 'icon' }))).toEqual(['ic', 'f', 'tx', 'btn'])
    expect(col(mixer(4, 4, { label: 'name' }))).toEqual(['tx', 'f', 'tx', 'btn'])
  })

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
    db: 75,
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
    expect(items(mic(2, 1))[2]).toMatchObject({ target: 'gain', fd: { db: 75, badge: false } })
    expect(items(mic(2, 1))[1]).toMatchObject({ t2: '+47 dB' })
    // a dB mic steps whole dB: 1 by default, else the tile's dbStep; a % mic keeps the % step
    expect(items(mic(2, 1))[2]).toMatchObject({ fd: { step: 100 / 75 } })
    expect(items(mic(2, 1, {}, { dbStep: 3 }))[2]).toMatchObject({ fd: { step: 4 } })
    expect(items(mic(2, 1, { db: undefined }, { step: 10 }))[2]).toMatchObject({ fd: { step: 10 } })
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

  it('the tile can leave out the balance and the effects', () => {
    expect(kinds(mic(2, 2, {}, { hide: ['bal'] }))).toEqual(['btn', 'tt', 'btn', 'tl', 'f'])
    expect(kinds(mic(2, 4, {}, { hide: ['bal', 'fx'] }))).toEqual(['tt', 'btn', 'btn', 'tx', 'f', 'tx'])
    expect(kinds(mic(2, 4, {}, { hide: ['fx'] }))).toEqual(['tt', 'btn', 'btn', 'tx', 'f', 'tx', 'tx', 'f', 'tx'])
  })

  it('gain lock locks the gain fader', () => {
    expect(items(mic(2, 2, { lock: true }))[2]).toMatchObject({ glyph: 'lock', bg: 'pc', act: { verb: 'lock' } })
    expect(items(mic(2, 2, { lock: true }))[4]).toMatchObject({ locked: true })
  })

  it('a non-Wave mic keeps the layout and says what it lacks', () => {
    const plain = { wave: false, db: undefined, gain: 48 }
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
  // The user's real outputs (2026-11), Wave Link's names.
  const REAL: WaveOutput[] = [
    { id: 'xlr', name: '2- Elgato Wave:XLR', glyph: '', level: 90, muted: false, mixId: '' },
    { id: 'g733', name: 'Speakers (2- Logitech G733 Gaming Headset)', glyph: '', level: 100, muted: false, mixId: 'p' },
    { id: 'stmic', name: 'Speakers (Steam Streaming Microphone)', glyph: '', level: 100, muted: false, mixId: '' },
    { id: 'ocu', name: 'Headphones (Oculus Virtual Audio Device)', glyph: '', level: 100, muted: false, mixId: '' },
    { id: 'stspk', name: 'Speakers (Steam Streaming Speakers)', glyph: '', level: 100, muted: false, mixId: '' },
    {
      id: 'omen',
      name: '1 - OMEN 27i IPS (AMD High Definition Audio Device)',
      glyph: '',
      level: 100,
      muted: false,
      mixId: 's',
    },
    { id: 'spdif', name: 'SPDIF Interface (Realtek USB2.0 Audio)', glyph: '', level: 100, muted: false, mixId: '' },
    { id: 'dock', name: 'Echo Cancelling Speakerphone (Logi Dock)', glyph: '', level: 70, muted: false, mixId: '' },
  ]
  const ONE_MIX = [MIXES[0]]
  const sw = (w: number, h: number, o: Partial<Parameters<typeof waveOutSwitch>[2]> = {}) =>
    waveOutSwitch(box(w, h), 'ok', { outputs: REAL, mixes: ONE_MIX, main: 'g733', pick: ['g733', 'dock'], ...o })
  const rows = (v: WaveVM) => v.groups.flatMap((g) => g.stacks).filter((s) => s.dir === 'row' && s.h !== undefined)

  it('compact 1×1 / 2×1: the main output, and a tap to the next offered (two = A ↔ B)', () => {
    const one = sw(1, 1)
    expect(one.tap).toEqual({ verb: 'main', id: 'dock' })
    expect(items(one).map((i) => i.k)).toEqual(['ic', 'tx', 'dots'])
    expect(items(one)[1]).toMatchObject({ txt: 'G733' })
    expect(items(one)[2]).toEqual({ k: 'dots', n: 2, at: 0, small: true })
    const two = sw(2, 1)
    expect(items(two)[1]).toMatchObject({ k: 'tt', t1: 'G733', t2: '→ Logi Dock', tone2: 'onVar' })
    expect(items(two)[0]).toMatchObject({ ic: { glyph: 'headset_mic', bg: 'pc' } })
    expect(sw(2, 1, { main: 'dock' }).tap).toEqual({ verb: 'main', id: 'g733' })
  })

  it('more than five offered count "3 of 8"; the main not offered goes to the first', () => {
    const all = sw(2, 1, { pick: undefined, main: 'stspk' }) // never set = every output
    expect(items(all)[2]).toMatchObject({ k: 'tx', txt: '5 of 8' })
    expect(items(sw(1, 1, { pick: [], main: 'stspk' }))[2]).toMatchObject({ txt: '5/8' })
    const out = sw(1, 1, { main: 'omen' })
    expect(out.tap).toEqual({ verb: 'main', id: 'g733' })
    expect(items(out)[0]).toMatchObject({ ic: { bg: 's2' } })
    expect(items(out)[2]).toMatchObject({ txt: 'Not in list' })
    expect(items(sw(2, 1, { main: 'omen' }))[1]).toMatchObject({ t2: '→ G733' })
    expect(items(sw(2, 1, { main: 'omen' }))).toHaveLength(2) // no position when not offered
  })

  it('next unplugged: no tap, says so; only one output; Wave Link names a main it does not list', () => {
    const gone = REAL.map((x) => (x.id === 'dock' ? { ...x, gone: true } : x))
    expect(sw(2, 1, { outputs: gone })).toMatchObject({ tap: undefined })
    expect(items(sw(2, 1, { outputs: gone }))[1]).toMatchObject({ t2: 'Logi Dock off', tone2: 'warn' })
    expect(items(sw(1, 1, { outputs: gone }))[2]).toMatchObject({ txt: 'Next off', tone: 'warn' })
    const three = gone.map((x) => (x.id === 'omen' ? { ...x, gone: true } : x))
    expect(items(sw(2, 1, { outputs: three, pick: ['g733', 'dock', 'omen'] }))[1]).toMatchObject({ t2: 'Others off' })
    expect(items(sw(2, 1, { pick: ['g733'] }))[1]).toMatchObject({ t2: 'Only output' })
    expect(items(sw(1, 1, { pick: ['g733'] }))[2]).toMatchObject({ txt: 'Only' })
    expect(sw(1, 1, { pick: ['g733'] }).tap).toBeUndefined()
    const lost = sw(1, 1, { main: 'unknown-id' })
    expect(items(lost)[1]).toMatchObject({ txt: 'Main output' })
    expect(items(lost)[0]).toMatchObject({ ic: { bg: 'pc', glyph: 'speaker' } }) // not in Wave Link's list → still shown as current
  })

  it('list 2×2 with two offered: tall rows (68), full names, the main on --pc with a check', () => {
    const l = sw(2, 2)
    expect(l.center).toBe(true)
    const r = rows(l)
    expect(r.map((x) => x.h)).toEqual([68, 68])
    expect(r[0]).toMatchObject({ bg: 'pc', act: undefined, r: 14 })
    expect(r[0].items[1]).toMatchObject({ t1: 'G733', t2: 'Speakers', tone2: 'onPc' }) // a 164-px row is narrow → short
    expect(r[0].items[2]).toMatchObject({ ic: { glyph: 'check_circle' } })
    expect(r[1]).toMatchObject({ bg: 's2', act: { verb: 'main', id: 'dock' } })
  })

  it('wide lists: one column for few, two for more; big rows read the full name and subtitle', () => {
    const wide = sw(4, 2, { pick: ['g733', 'dock'] })
    const r = rows(wide)
    expect(r).toHaveLength(2)
    expect(r[0]).toMatchObject({ w: 324, h: 68 })
    expect(r[0].items[1]).toMatchObject({ t1: 'Logitech G733 Gaming Headset', t2: 'Speakers', fs: 14.5 })
    const five = sw(4, 4, { pick: ['g733', 'dock', 'omen', 'spdif', 'xlr'] })
    expect(five.groups.map((g) => g.stacks.length)).toEqual([2, 2, 1])
    expect(rows(five)[0].items[1]).toMatchObject({ t1: 'G733' })
  })

  it('eight on a 2×2 page, with dots; a later page; the subtitle shortens on narrow rows', () => {
    const all = sw(2, 2, { pick: [] })
    expect(all.center).toBe(false)
    expect(rows(all)).toHaveLength(2)
    expect(items(all).at(-1)).toEqual({ k: 'dots', n: 4, at: 0 })
    const p2 = sw(2, 2, { pick: [], page: 3 })
    expect(rows(p2).map((x) => x.items[1])).toMatchObject([
      { t1: 'SPDIF', t2: 'Realtek USB' },
      { t1: 'Logi Dock', t2: 'Speakerphone' },
    ])
    expect(sw(2, 2, { pick: [], page: 99 }).groups.at(-1)?.stacks[0].items[0]).toMatchObject({ at: 3 })
    expect(rows(sw(4, 4, { pick: [] }))[0]).toMatchObject({ h: 52 })
  })

  it('a 2×2 on small phone cells (~95 px): icon-only rows; switching / muted show in the icon', () => {
    const tiny = (o: Partial<Parameters<typeof waveOutSwitch>[2]> = {}) =>
      rows(
        waveOutSwitch({ w: 2, h: 2, width: 95, height: 180 }, 'ok', {
          outputs: REAL.map((x) => (x.id === 'omen' ? { ...x, muted: true } : x)),
          mixes: ONE_MIX,
          main: 'g733',
          pick: ['g733', 'dock', 'omen'],
          ...o,
        }),
      )
    const r = tiny({ pending: 'dock' })
    expect(r.map((x) => x.items.map((i) => i.k))).toEqual([['ic'], ['ic'], ['ic']])
    expect(r[0]).toMatchObject({ bg: 'pc', jc: 'center', items: [{ ic: { glyph: 'headset_mic', fg: 'onPc' } }] })
    expect(r[1]).toMatchObject({ ring: 'primary', items: [{ ic: { glyph: 'progress_activity' } }] })
    const gone = tiny({ outputs: REAL.map((x) => (x.id === 'dock' ? { ...x, gone: true } : x)) })[1]
    expect(gone).toMatchObject({ op: 0.5, act: undefined })
    expect(r[2]).toMatchObject({
      act: { verb: 'main', id: 'omen' },
      items: [{ ic: { glyph: 'volume_off', fg: 'crit' } }],
    })
  })

  it('the main not offered: "Now on …" above the list, nothing marked', () => {
    const l = sw(2, 2, { main: 'omen' })
    expect(l.groups[0]).toMatchObject({ h: 22 })
    expect(items(l)[1]).toMatchObject({ txt: 'Now on OMEN 27i' })
    expect(rows(l).every((x) => x.bg === 's2')).toBe(true)
  })

  it('unplugged / muted / switching rows, and the mix only with two or more', () => {
    const st = REAL.map((x) => (x.id === 'dock' ? { ...x, gone: true } : x.id === 'omen' ? { ...x, muted: true } : x))
    const r = rows(sw(4, 2, { outputs: st, pick: ['g733', 'dock', 'omen'], pending: 'xlr' }))
    expect(r[1]).toMatchObject({ op: 0.5, act: undefined })
    expect(r[1].items[1]).toMatchObject({ t2: 'Unplugged', tone2: 'warn' })
    expect(r[2].items[1]).toMatchObject({ t2: 'Muted', tone2: 'crit' })
    expect(r[2].items[2]).toMatchObject({ ic: { glyph: 'volume_off', fg: 'crit' } })
    const pe = rows(sw(4, 2, { pick: ['g733', 'xlr'], pending: 'xlr' }))[1]
    expect(pe).toMatchObject({ ring: 'primary' })
    expect(pe.items[1]).toMatchObject({ t2: 'Switching…' })
    expect(pe.items[2]).toMatchObject({ ic: { glyph: 'progress_activity', fg: 'primary' } })
    expect(rows(sw(4, 2, { pick: ['g733', 'xlr'], pending: 'g733' }))[0].ring).toBeUndefined() // already main
    const two = rows(sw(4, 2, { mixes: MIXES, pick: ['g733', 'omen', 'xlr'] }))
    expect(two.map((x) => x.items[1])).toMatchObject([{ t2: 'Personal Mix' }, { t2: 'Stream Mix' }, { t2: 'No mix' }])
    expect(rows(sw(2, 2, { mixes: MIXES }))[0].items[1]).toMatchObject({ t2: 'Personal' })
    const muteMain = REAL.map((x) => (x.id === 'g733' ? { ...x, muted: true } : x))
    expect(rows(sw(2, 2, { outputs: muteMain }))[0].items[2]).toMatchObject({
      ic: { glyph: 'check_circle', fg: 'onPc' },
    })
  })

  it('closed / connecting / no outputs', () => {
    const at = (w: number, h: number, conn: 'closed' | 'connecting' | 'ok', outputs = REAL) =>
      waveOutSwitch(box(w, h), conn, { outputs, mixes: ONE_MIX, main: 'g733' }).msg
    expect(at(2, 1, 'closed')).toEqual({ glyph: 'tune', title: 'Closed', sub: '' })
    expect(at(2, 2, 'closed')).toEqual({ glyph: 'tune', title: 'Wave Link is closed', sub: 'Open it on the PC' })
    expect(at(2, 2, 'connecting')?.title).toBe('Connecting…')
    expect(at(1, 1, 'ok', [])).toEqual({ glyph: 'speaker_group', title: 'No outputs', sub: '' })
    expect(at(2, 2, 'ok', [])).toEqual({
      glyph: 'speaker_group',
      title: 'No outputs in Wave Link',
      sub: 'Plug in a device or add one in Wave Link',
    })
  })
})
