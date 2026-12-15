import { spanPx } from '@lazarus-ui/core'
import { describe, expect, it } from 'vitest'
import { stCells } from '../steamLayout'
import { type SteamPerson, type SteamTileData, steamVM } from '../steamSocial'
import { TILE_TEXT, tileText, withText } from '../text'
import type { Kind } from '../tileSizing/kind'
import { frameTile } from '../tileSizing/frame'
import { faderTileIn, type WaveChannel, waveFaderTile, waveMicTile, waveMixer, waveOutSwitch } from '../waveTiles'
import { type WxData, wxDaily, wxForecast, wxHourly, wxWeather } from '../weatherTiles'
import {
  BAR_TILE,
  BUTTON_TILE,
  type ButtonKindData,
  FEED_TILE,
  GAUGE_TILE,
  GRAPH_TILE,
  LAUNCH_TILE,
  LYRICS_TILE,
  markAt,
  PLAYLIST_TILE,
  QUEUE_TILE,
  STEAM_TILE,
  svgFromDataUri,
  TRANSPORT_ROW_TILE,
  TRANSPORT_TILE,
  VALUE_TILE,
  VBAR_TILE,
  WAVE_TILE,
  WX_STATE_TILE,
  wxOverlay,
} from '.'

// Every widget kind at every footprint up to 4×4 (and a long strip, a tall column), with each kind's data varied to
// reach every branch of its builder: each frame fills its box with finite numbers, and nothing throws.

const SIZES: [number, number][] = []
for (let w = 1; w <= 4; w++) for (let h = 1; h <= 4; h++) SIZES.push([w, h])
SIZES.push([6, 1], [1, 6], [8, 2])
const box = (w: number, h: number, cell = 74) => [spanPx(w, cell), spanPx(h, cell)] as const

/** Frames `kind` with each data at every size; checks each frame is whole. */
function sweep<D>(kind: Kind<D>, ds: D[], cells = [74, 52]) {
  let frames = 0
  for (const d of ds)
    for (const cell of cells)
      for (const [w, h] of SIZES) {
        const [W, H] = box(w, h, cell)
        const f = frameTile(kind, W, H, { cell, d })
        expect(f.nodes.length, `${kind.name} ${w}×${h}`).toBeGreaterThan(0)
        expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity|undefinedpx/)
        frames++
      }
  return frames
}

const ART = 'data:image/png;base64,AA'
const SVG = "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg'><rect/></svg>"

describe('widget kinds at every size', () => {
  it('value: readings, no reading, alerts, history, second row, accent, fitted width', () => {
    const h = [3, 5, 4, 8, 6, 7, 9, 5]
    sweep(VALUE_TILE, [
      { label: 'CPU temp', value: 62, unit: '°C', warn: 75, crit: 85, history: h },
      { label: 'CPU temp', value: 80, unit: '°C', warn: 75, crit: 85, history: h, sub: { label: '1% low', value: 38 } },
      { label: 'GPU hotspot temperature', value: 96, unit: '°C', warn: 75, crit: 85, sub: null, digits: 1 },
      { label: 'FPS', value: 1440, unit: '', accent: 'var(--warn)', chars: 6, sub: { label: 'low', value: null } },
      { label: 'Fan', value: null, unit: 'rpm', history: [] },
      { label: '', value: 0.5, unit: 'GHz', digits: 2, history: [1] },
    ])
  })

  it('bars: detents, long units, ranges, alerts, no reading', () => {
    const bars = [
      { label: 'GPU load', value: 68, unit: '%', mark: true },
      { label: 'GPU load', value: 97, unit: '%', mark: 80 },
      { label: 'RAM', value: 12, max: 16, unit: '/ 16 GB' },
      { label: 'VRAM used', value: 7.5, max: 24, unit: 'GB of VRAM' },
      { label: 'CPU temp', value: 91, unit: '°C', warn: 75, crit: 85 },
      { label: 'CPU temp', value: 78, unit: '°C', warn: 75, crit: 85, min: 20, max: 100 },
      { label: 'Fan', value: null, unit: 'rpm' },
      { label: 'Battery', value: 40, min: 50, max: 50 },
      { label: 'Load', value: 30 },
    ]
    sweep(BAR_TILE, bars)
    sweep(VBAR_TILE, bars)
    expect(markAt(true, 100)).toBe(90)
    expect(markAt(50, 200, 100)).toBeCloseTo(0)
    expect(markAt(undefined, 100)).toBeNull()
    expect(markAt(5, 10, 10)).toBeNull()
  })

  it('gauge: limits, a custom value colour, no reading', () => {
    sweep(GAUGE_TILE, [
      { label: 'GPU temp', value: 71, unit: '°C', warn: 75, crit: 85 },
      { label: 'GPU temp', value: 80, unit: '°C', warn: 75, crit: 85 },
      { label: 'CPU temp', value: 91, unit: '°C', warn: 75, crit: 85, min: 20, max: 110, textColor: 'var(--tertiary)' },
      { label: 'Pump', value: null },
    ])
  })

  it('graph: area / line, a budget line, a fixed axis, footers, a flat and a short series', () => {
    const h = [8, 7.1, 9.4, 6.2, 13.8, 7.9, 8.4, 7.1]
    sweep(GRAPH_TILE, [
      {
        label: 'Frametime',
        value: 7.1,
        unit: 'ms',
        digits: 1,
        history: h,
        budgetVal: 16.7,
        subLabels: [{ label: 'avg', value: '7.9' }],
      },
      {
        label: 'CPU clock',
        value: 4.6,
        unit: 'GHz',
        digits: 2,
        history: h,
        chartType: 'line',
        strokeColor: 'var(--ok)',
      },
      { label: 'Load', value: 40, history: h, range: [0, 100], subLabels: [{ label: 'max', value: null }] },
      { label: 'Load', value: null, history: [5, 5, 5], range: [10, 10] },
      { label: 'Load', value: 3, history: [3] },
      { label: 'Load', value: 3, history: [], range: [0, 10] },
    ])
  })

  it('buttons: a button, a chip row, a text tile, a picture (image or SVG, inset), every tone', () => {
    const k = (d: ButtonKindData['d'], o: Partial<ButtonKindData> = {}): ButtonKindData => ({ d, ...o })
    sweep(
      BUTTON_TILE,
      [
        k({ icon: 'mic', primary: 'Mute' }),
        ...(['crit', 'critC', 'critGlyph', 'ok', 'accent', 'tertiary', 'pc'] as const).map((tone) =>
          k({ icon: 'mic', primary: 'Mute', secondary: 'Night Crew', tone }),
        ),
        k({ icon: 'videocam', primary: 'Camera', badge: 'lock', dim: true }),
        k({
          icon: 'graphic_eq',
          primary: 'Sasha',
          secondary: 'speaking',
          highlight: true,
          secondaryMono: true,
          tone: 'ok',
        }),
        k({ icon: 'headphones', primary: 'Arctis', pager: [1, 3] }),
        k({ primary: '21:41', secondary: 'local time' }),
        k({ primary: 'Two\nlines', fontSize: 30 }),
        k({ primary: '🦆' }),
        k({}, { displayName: 'Deck' }),
        k({}, { title: 'Plugin' }),
        k({ primary: 'Pog', imagePad: true }, { image: ART, displayName: 'Pog' }),
        k({ primary: 'Pog' }, { image: ART }),
        k({}, { svg: '<svg/>', displayName: 'Vector' }),
        k({ imagePad: true }, { svg: '<svg/>' }),
        k({ primary: 'Coloured' }, { color: '#ff0000' }),
      ],
      [74],
    )
  })

  it('reads SVG markup out of data URIs: raw, percent-encoded, base64; junk trimmed; none from other images', () => {
    expect(svgFromDataUri(SVG)).toContain('<svg')
    expect(svgFromDataUri(`data:image/svg+xml,${encodeURIComponent('<svg><rect/></svg>')}`)).toBe('<svg><rect/></svg>')
    expect(svgFromDataUri(`data:image/svg+xml;base64,${btoa('<svg><g/></svg>')}`)).toBe('<svg><g/></svg>')
    expect(svgFromDataUri('data:image/svg+xml;base64,@@@')).toBeNull()
    // A body that won't decode is kept as it is.
    expect(svgFromDataUri('data:image/svg+xml,%E0%A4%A')).toBe('%E0%A4%A')
    expect(svgFromDataUri('data:image/svg+xml,plain')).toBe('plain')
    expect(svgFromDataUri('data:image/svg+xml,<svg><g/></svg>;junk')).toBe('<svg><g/></svg>')
    expect(svgFromDataUri('data:image/svg+xml;base64,')).toBeNull()
    expect(svgFromDataUri(ART)).toBeNull()
  })

  it('actions: every kind, states, a custom glyph or image, icon only, a withheld target', () => {
    const kinds = [
      'launch',
      'folder',
      'file',
      'url',
      'shortcut',
      'screenshot',
      'text',
      'command',
      'sound',
      'multi',
      'odd',
    ]
    sweep(
      LAUNCH_TILE,
      [
        ...kinds.map((kind) => ({
          action: { kind, target: 'x' },
          displayName: kind === 'shortcut' ? undefined : 'Go',
        })),
        { action: { kind: 'screenshot' } },
        { action: { kind: 'launch' } },
        { action: { kind: 'launch', set: true } },
        { action: { kind: 'launch', target: 'cs2.exe' }, state: 'pressed' as const, color: 'var(--ok)' },
        { action: { kind: 'launch', target: 'cs2.exe' }, state: 'failed' as const },
        { action: { kind: 'launch', target: 'cs2.exe' }, state: 'unset' as const },
        { action: { kind: 'launch', target: 'cs2.exe', iconData: ART } },
        { action: { kind: 'launch', target: 'cs2.exe', icon: 'bolt', iconOnly: true } },
        { mark: 'Deck' },
        {},
      ].flatMap((d) => [1, 2, 3].map((w) => ({ ...d, w, h: w === 3 ? 1 : w }))),
      [74],
    )
  })

  it('transport: each button, accent, round; the row playing, paused, unable to skip', () => {
    sweep(TRANSPORT_TILE, [
      { icon: 'play_arrow', accent: true, round: true },
      { icon: 'pause', accent: true },
      { icon: 'skip_previous' },
      { icon: 'unknown_glyph' },
    ])
    sweep(TRANSPORT_ROW_TILE, [{ playing: true }, { playing: false, canPrev: false, canNext: false }])
  })

  it('lyrics: lines on and off art, focus, sizes, alignment, loading, none', () => {
    const lines = ['one line', 'two line', 'three line', 'four line', 'five line']
    sweep(LYRICS_TILE, [
      { track: 'T', artist: 'A', lines, idx: 2 },
      { track: 'T', artist: 'A', lines, idx: 0, art: ART, size: 'l', align: 'center', around: 1 },
      { track: 'T', artist: '', lines, idx: 4, size: 's' },
      { track: 'T', artist: 'A', lines: [], idx: 0, loading: true, art: ART },
      { track: 'T', artist: '', lines: [], idx: 0 },
    ])
  })

  it('feed: items with and without authors, avatars, ages, unread, authorizing, empty', () => {
    const now = 10 * 86_400_000
    const items = [
      { title: 'Kira in #clips', name: 'Kira', body: 'gg', at: now },
      { title: 'Dmitri sent a DM', name: 'Dmitri', body: 'ready?', icon: ART, at: now - 5 * 60_000 },
      { title: 'Server notice', name: 'Someone else', body: 'x', at: now - 3 * 3_600_000 },
      { title: '', body: 'no title', at: now - 3 * 86_400_000 },
      { body: 'undated' },
    ]
    sweep(FEED_TILE, [
      { items, unread: 3, now, title: 'Discord' },
      { items, now },
      { needsAuth: true, authTitle: 'Enable' },
      { needsAuth: true, unread: 4 },
      { items: [] },
      {},
    ])
  })

  it('queue: playing, paused, nothing playing, loading, capped, without covers', () => {
    const items = Array.from({ length: 24 }, (_, i) => ({
      title: `Song ${i}`,
      artist: i % 2 ? 'Band' : undefined,
      cover: i % 3 ? undefined : ART,
    }))
    const now = { title: 'Now', artist: 'Band', cover: ART }
    sweep(QUEUE_TILE, [
      { items, now, playing: true },
      { items: items.slice(0, 2), now: { title: 'Now' }, playing: false, noCovers: true, max: 1 },
      { items: [], now, max: 99 },
      { items: [], loading: true },
      { items },
    ])
  })

  it('playlists: covers, specials, games, mosaic, shapes, pages, states, source, empty messages', () => {
    const items = [
      { id: 'liked', title: 'Liked Songs', special: 'liked' as const },
      { id: 'dj', title: 'DJ', special: 'dj' as const },
      { id: 'a', title: 'Daily Mix 1' },
      { id: 'b', title: 'Release Radar', cover: ART },
      { id: 'c', title: 'Discover Weekly' },
      { id: 'd', title: 'On Repeat' },
      { id: 'e', title: 'Radio Hits' },
      { id: 'f', title: 'Lo-fi focus' },
      { title: 'No id' },
      ...Array.from({ length: 14 }, (_, i) => ({ id: `x${i}`, title: `List ${i}` })),
    ]
    const games = [
      { id: 'g1', title: 'Hollow Reach', game: { running: true } },
      { id: 'g2', title: 'Ashfall Protocol', cover: ART, game: { dl: 40 } },
      { id: 'g3', title: 'Old', game: { off: true } },
      { id: 'g4', title: 'x', game: {} },
    ]
    sweep(PLAYLIST_TILE, [
      { items, playingId: 'b' },
      { items, mosaic: true, playingId: 'a', starting: 'c', page: 1 },
      { items, page: 99, source: { icon: 'favorite', label: 'Favorites' } },
      { items: games, aspect: 1.5, source: { icon: 'sports_esports', label: 'Library' } },
      { items: games, aspect: 0.467, mosaic: true },
      { items: [], state: 'auth' },
      { items: [], state: 'loading' },
      { items: [], state: 'empty' },
      { items: [], empty: { icon: 'sports_esports', title: 'No games', short: 'None', sub: 'Install one' } },
      { items: [] },
    ])
  })

  it('a running game wears a status dot that rests under Reduce Motion (live), not a loading placeholder (skel)', () => {
    const [W, H] = box(2, 2)
    const f = JSON.stringify(
      frameTile(PLAYLIST_TILE, W, H, {
        cell: 74,
        d: { items: [{ id: 'g1', title: 'Hollow Reach', game: { running: true } }], aspect: 1.5 },
      }),
    )
    expect(f).toContain('"anim":"live"')
    expect(f).not.toContain('"anim":"skel"')
  })

  it('a host that answers page turns slowly can give the wall a longer wait; none leaves the pager its default', () => {
    const items = Array.from({ length: 30 }, (_, i) => ({ id: `p${i}`, title: `List ${i}` }))
    const pager = (d: object) => {
      const [W, H] = box(2, 2)
      const s = JSON.stringify(frameTile(PLAYLIST_TILE, W, H, { cell: 74, d: { items, ...d } }))
      return JSON.parse(/"pager":(\{[^}]*\})/.exec(s)?.[1] ?? 'null')
    }
    expect(pager({ pageWait: 1500 })).toEqual({ page: 0, count: expect.any(Number), wait: 1500 })
    expect(pager({}).wait).toBeUndefined()
  })
})

describe('plugin widgets at every size', () => {
  const now = Date.UTC(2026, 0, 1)
  const people: SteamPerson[] = [
    { id: 'a', name: 'Mika', status: 'ingame', game: 'Hollow Reach', gameArt: ART },
    { id: 'b', name: 'Yuki', status: 'online', avatar: ART },
    { id: 'c', name: 'Petro', status: 'away' },
    { id: 'd', name: 'Ines', status: 'busy' },
    { id: 'e', name: 'Kai', status: 'snooze' },
    { id: 'f', name: 'Ren', status: 'offline', ago: '2 h ago' },
    { id: 'g', name: 'Sol', status: 'invisible' },
  ]
  const game = {
    id: '1',
    name: 'Hollow Reach',
    art: { header: ART, capsule: ART, hero: ART, logo: ART },
    hours: 214,
    last: 'Today',
    sizeGb: 48,
    dl: 40,
  }
  const bare = { id: '2', name: 'Ashfall Protocol' }
  const ach = {
    n: 18,
    m: 52,
    latest: [{ name: 'First', rarity: 61, icon: ART }],
    rarest: [{ name: 'Rare', rarity: 0.4 }],
    next: [{ name: 'Next', rarity: 12 }],
  }
  const STEAM: SteamTileData[] = [
    ...['idle', 'running', 'launching', 'updating', 'notInstalled', 'steamOff'].flatMap((state) => [
      { view: 'game' as const, game, state, caption: 'hours' as const },
      { view: 'game' as const, game: bare, state, caption: 'last' as const, art: 'hero' as const },
    ]),
    { view: 'game', game, state: 'running', startedAt: now - 83 * 60_000, art: 'capsule' },
    { view: 'game', game, caption: 'none', art: 'header' },
    { view: 'now', game, state: 'running', startedAt: now - 3_600_000, ach },
    { view: 'now', game: bare, state: 'running', noSession: true },
    { view: 'now', game, state: 'idle' },
    { view: 'now', state: 'closed' },
    { view: 'now' },
    ...['downloading', 'updating', 'installing', 'paused', 'idle'].flatMap((state) => [
      {
        view: 'downloads' as const,
        game,
        state,
        dl: { pct: 40, speed: '18 MB/s', done: '1.4', total: '2.1 GB', queue: 2 },
      },
      {
        view: 'downloads' as const,
        game: bare,
        state,
        brief: true,
        dl: { pct: 100, speed: '', done: '', total: '', queue: 0 },
      },
    ]),
    ...(['online', 'away', 'invisible', 'offline'] as const).map((status) => ({
      view: 'status' as const,
      status,
      me: { id: 'me', name: 'Me', status, avatar: ART },
    })),
    { view: 'status', status: 'online', key: true },
    { view: 'friend', friend: people[0] },
    { view: 'friend', friend: people[5] },
    { view: 'friend' },
    { view: 'friends', friends: people },
    { view: 'friends', friends: people.slice(5) },
    { view: 'friends', friends: [] },
    { view: 'friends', private: true },
    { view: 'friends', needKey: 'Friends' },
    { view: 'online', friends: people },
    { view: 'online', friends: people, ingameOnly: true },
    { view: 'online', friends: people.slice(5) },
    ...(['latest', 'rare', 'next'] as const).map((achList) => ({ view: 'ach' as const, game, ach, achList })),
    { view: 'ach', game, ach: { n: 52, m: 52 } },
    { view: 'ach', game: bare, ach: { n: 0, m: 0 } },
    { view: 'ach', state: 'loading', game },
    { view: 'ach', state: 'none', game },
    { view: 'ach' },
    { view: 'pulse', game, players: '41 203', news: 'Patch 1.4 is live', date: '3 Oct' },
    { view: 'pulse', game: bare },
    { view: 'pulse' },
  ]

  it('steam: every view and state', () => {
    for (const d of STEAM)
      for (const [w, h] of SIZES) {
        const [W, H] = box(w, h)
        const cells = stCells(W, H)
        const vm = withText(TILE_TEXT, () => steamVM(d, ...cells, W, H, now))
        const f = frameTile(STEAM_TILE, W, H, { cell: 74, d: { vm, cells } })
        expect(JSON.stringify(f), `${d.view} ${w}×${h}`).not.toMatch(/NaN|Infinity/)
      }
  })

  it('steam: the live badge dot rests under Reduce Motion (live); only loading placeholders breathe (skel)', () => {
    const anims = new Set<string>()
    for (const d of STEAM)
      for (const [w, h] of SIZES) {
        const [W, H] = box(w, h)
        const cells = stCells(W, H)
        const vm = withText(TILE_TEXT, () => steamVM(d, ...cells, W, H, now))
        const f = JSON.stringify(frameTile(STEAM_TILE, W, H, { cell: 74, d: { vm, cells } }))
        for (const m of f.matchAll(/"anim":"(\w+)"/g)) anims.add(`${d.view}/${d.state ?? ''}/${m[1]}`)
      }
    expect([...anims].filter((a) => a.endsWith('/live')).length).toBeGreaterThan(0)
    // A placeholder means loading: no running, live game wears one.
    expect([...anims].filter((a) => a.includes('/running/skel'))).toEqual([])
  })

  const CH = (id: string, name: string, o: Partial<WaveChannel> = {}): WaveChannel => ({
    id,
    name,
    glyph: 'tune',
    apps: ['app.exe'],
    mixes: { p: { level: 70, muted: id === 'mic' }, s: { level: 40, muted: false } },
    effects: [{ id: 'fx', name: 'Noise', on: true }],
    ...o,
  })
  const chs = [
    CH('sys', 'System', { hue: 210 }),
    CH('mic', 'Wave:XLR', { meter: [50, 40] }),
    CH('game', 'Game', { uri: ART, app: true }),
    CH('music', 'Music', { uri: SVG }),
    CH('web', 'Browser'),
    CH('chat', 'Voice chat', { hue: 330, meter: [90, 95] }),
  ]
  const mixes = [
    { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false },
    { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: true },
  ]
  const outputs = [
    { id: 'hp', name: 'Speakers (2- Logitech G733 Gaming Headset)', glyph: '', level: 72, muted: false, mixId: 'p' },
    { id: 'spk', name: 'Echo Cancelling Speakerphone (Logi Dock)', glyph: '', level: 40, muted: true, mixId: 'p' },
    { id: 'obs', name: 'Speakers (Steam Streaming Speakers)', glyph: '', level: 100, muted: false, mixId: 's' },
    { id: 'xlr', name: '2- Elgato Wave:XLR', glyph: '', level: 90, muted: false, mixId: '' },
    { id: 'gone', name: 'AirPods', glyph: '', level: 60, muted: false, mixId: 'x', gone: true },
  ]
  const mic = {
    name: 'Wave:XLR',
    wave: true,
    muted: false,
    gain: 62,
    db: 75,
    bal: -20,
    lock: true,
    fx: [
      { id: 'clip', name: 'Clipguard', on: true },
      { id: 'low', name: 'Low cut', on: false },
    ],
    meter: [40, 50] as [number, number],
  }

  it('wave link: mixer, fader, mic and output switch in every state', () => {
    const s = { conn: 'ok' as const, channels: chs, mixes, outputs, step: 5 }
    for (const [w, h] of SIZES) {
      const [W] = box(w, h)
      const b = { w, h, width: W }
      const vms = [
        waveMixer(b, {
          conn: 'ok',
          mixes,
          mix: 'p',
          channels: chs,
          show: [...chs.map((c) => c.id), 'removed'],
          page: 0,
        }),
        waveMixer(b, {
          conn: 'ok',
          mixes,
          mix: 's',
          channels: chs,
          show: chs.map((c) => c.id),
          page: 1,
          meters: true,
          compact: true,
        }),
        waveMixer(b, { conn: 'ok', mixes, mix: 'p', channels: chs, show: [], page: 0, label: 'icon' }),
        waveMixer(b, { conn: 'ok', mixes: [], mix: '', channels: chs, show: ['sys'], page: 0, label: 'name' }),
        waveMixer(b, { conn: 'closed', mixes, mix: 'p', channels: chs, show: [], page: 0 }),
        waveMixer(b, { conn: 'connecting', mixes, mix: 'p', channels: chs, show: [], page: 0 }),
        ...(['ch', 'mix', 'out'] as const).flatMap((k) => [
          waveFaderTile(b, faderTileIn(k, k === 'ch' ? 'mic' : k === 'mix' ? 's' : 'spk', 'p', { ...s, meters: true })),
          waveFaderTile(b, faderTileIn(k, 'missing', 'all', s)),
        ]),
        waveFaderTile(b, faderTileIn('ch', 'sys', 'all', s)),
        waveMicTile(b, 'ok', mic, { meters: true }),
        waveMicTile(b, 'ok', { ...mic, muted: true, lock: false, wave: false, db: undefined }, { hide: ['bal', 'fx'] }),
        waveMicTile(b, 'ok', null),
        waveMicTile(b, 'closed', mic),
        waveOutSwitch(b, 'ok', { outputs, mixes, main: 'hp' }),
        waveOutSwitch(b, 'ok', { outputs, mixes, main: 'spk', pick: ['hp', 'spk'], pending: 'hp' }),
        waveOutSwitch(b, 'ok', { outputs, mixes, main: 'nope', pick: ['obs'], page: 1 }),
        waveOutSwitch(b, 'ok', { outputs: [], mixes, main: '' }),
      ]
      for (const vm of vms) {
        const f = frameTile(WAVE_TILE, ...box(w, h), { cell: 74, d: { vm } })
        expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/)
      }
    }
  })

  it('weather: the messages, the skeleton, and what lies over the weather', () => {
    const wx: WxData = {
      place: 'Berlin',
      cc: 'DE',
      upd: '11:00',
      now: { t: 4, feels: 1, k: 'overcast', hum: 85, wind: 7, prec: 0 },
      today: { hi: 7, lo: 2, rain: 0, rise: '07:15', set: '16:24' },
      hours: [[12, 4, 'overcast', 0, false]],
      days: [['Today', 'rain', 7, 2, 60]],
      night: false,
    }
    for (const [w, h] of SIZES) {
      const [W, H] = box(w, h)
      const b = { w, h, width: W, height: H }
      for (const state of ['loading', 'nocity', 'notfound', 'offline'] as const)
        for (const build of [wxWeather, wxHourly, wxDaily, wxForecast]) {
          const vm = withText(TILE_TEXT, () => build(b, null, { state, query: 'Atlantis' }))
          const f = frameTile(WX_STATE_TILE, W, H, { cell: 74, d: { vm } })
          expect(JSON.stringify(f)).not.toMatch(/NaN|Infinity/)
        }
      for (const state of ['refreshing', 'stale'] as const) {
        const vm = withText(TILE_TEXT, () => wxWeather(b, wx, { state }))
        for (const stale of [true, false]) expect(wxOverlay(W, H, vm, stale, 'var(--s2)')).toBeTruthy()
      }
    }
  })

  it('every kind draws in another dictionary', () => {
    const f = frameTile(FEED_TILE, 163, 163, {
      cell: 74,
      d: { unread: 2, items: [] },
      text: { feedNew: (n) => `${n} neu` },
    })
    expect(JSON.stringify(f)).toContain('2 neu')
    expect(tileText().feedNew(2)).toBe('2 new')
  })
})
