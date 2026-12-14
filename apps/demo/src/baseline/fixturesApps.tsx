import {
  CoversTile,
  LyricsWidget,
  NowPlayingTile,
  PlaylistGrid,
  QueueWidget,
  ScenesTile,
  SteamWidget,
  type SteamTileData,
  TransportRow,
  TransportTile,
  type WaveTileData,
  WaveWidget,
  type WeatherTileData,
  WeatherWidget,
} from '@lazarus-ui/tiles'
import { ART, LYRICS, NP } from '../data'
import { add, S } from './fixtureKit'

// ── media
const NPD = {
  title: NP.track,
  artist: NP.artist,
  album: NP.album,
  pos: NP.pos,
  len: NP.len,
  playing: true,
  shuffle: false,
  repeat: 'all' as const,
  like: true,
}
add('np', S('1x1', '2x1', '4x1', '2x2', '4x2', '3x3', '4x4', '2x4'), (t, b) => <NowPlayingTile t={t} box={b} d={NPD} />)
add('np-media', S('4x2', '4x3'), (t, b) => (
  <NowPlayingTile
    t={t}
    box={b}
    d={{ ...NPD, shuffle: undefined, repeat: undefined, like: undefined, showCover: false, skip10: true, vol: 0.45 }}
  />
))
add('np-idle', S('2x2'), (t, b) => <NowPlayingTile t={t} box={b} d={{ ...NPD, idle: true, player: 'Spotify' }} />)
add('lyrics', S('2x2', '4x2', '4x3', '2x4', '4x4'), (t, b) => (
  <LyricsWidget t={t} box={b} track={NP.track} artist={NP.artist} lines={LYRICS} idx={2} />
))
add('lyrics-none', S('4x2'), (t, b) => (
  <LyricsWidget t={t} box={b} track="Low Orbit" artist="Kiln & Glass" lines={[]} idx={0} />
))
add('lyrics-loading', S('4x2'), (t, b) => (
  <LyricsWidget t={t} box={b} track="Low Orbit" artist="Kiln & Glass" lines={[]} idx={0} loading />
))
for (const [n, icon, accent, round] of [
  ['prev', 'skip_previous', false, false],
  ['play', 'play_arrow', true, true],
  ['pause', 'pause', true, false],
] as const)
  add(`transport-${n}`, S('1x1'), (t, b) => <TransportTile t={t} box={b} icon={icon} accent={accent} round={round} />)
add('transport-row', S('3x1', '4x1', '2x1'), (t, b) => <TransportRow t={t} box={b} playing />)
add('transport-row-paused', S('3x1'), (t, b) => <TransportRow t={t} box={b} playing={false} canNext={false} />)
const Q = [
  { title: 'Engine Hum', artist: 'Night Sequence', cover: ART },
  { title: 'Rear View', artist: 'Kiln & Glass' },
  { title: 'Signal Green', artist: 'Low Orbit' },
  { title: 'Nowhere Else', artist: 'Night Sequence' },
]
add('queue', S('2x1', '2x2', '2x3', '4x2', '4x1', '2x4', '4x4'), (t, b) => (
  <QueueWidget t={t} box={b} now={{ title: NP.track, artist: NP.artist, cover: ART }} items={Q} playing />
))
add('queue-paused', S('2x3'), (t, b) => (
  <QueueWidget t={t} box={b} now={{ title: NP.track, artist: NP.artist }} items={Q} />
))
add('queue-none', S('2x3'), (t, b) => <QueueWidget t={t} box={b} items={Q} />)
add('queue-loading', S('2x3'), (t, b) => <QueueWidget t={t} box={b} items={[]} loading />)
const PL = [
  { id: 'liked', title: 'Liked Songs', special: 'liked' as const },
  { id: 'dj', title: 'DJ', special: 'dj' as const },
  ...['Daily Mix 1', 'Focus Flow', 'Night Drive', 'Lo-fi Beats', 'Rap Caviar', 'Chill Hits', 'Deep Focus', 'Indie'].map(
    (title, i) => ({ id: `p${i}`, title, ...(i % 3 === 0 ? { cover: ART } : {}) }),
  ),
]
add('playlists', S('1x1', '2x1', '2x2', '4x2', '4x4', '2x4', '4x1'), (t, b) => (
  <PlaylistGrid t={t} box={b} items={PL} playingId="p1" />
))
add('playlists-mosaic', S('4x2', '4x4'), (t, b) => <PlaylistGrid t={t} box={b} items={PL} mosaic />)
add('playlists-auth', S('2x2', '1x1'), (t, b) => <PlaylistGrid t={t} box={b} items={[]} state="auth" />)
add('playlists-empty', S('2x2'), (t, b) => <PlaylistGrid t={t} box={b} items={[]} />)
add('playlists-loading', S('2x2'), (t, b) => <PlaylistGrid t={t} box={b} items={[]} state="loading" />)
add('covers', S('1x1', '2x2', '4x2', '4x4', '2x4'), (t, b) => <CoversTile t={t} box={b} items={PL} playingId="p1" />)
add('covers-mosaic', S('4x4'), (t, b) => <CoversTile t={t} box={b} items={PL} mosaic />)
add('scenes', S('1x1', '2x1', '2x2', '4x2', '4x4'), (t, b) => (
  <ScenesTile
    t={t}
    box={b}
    scenes={['Starting', 'Gameplay', 'Just chatting', 'BRB', 'Ending']}
    live="Gameplay"
    preview="BRB"
  />
))

// ── steam
const GAME = {
  id: '1',
  name: 'Ashfall Protocol',
  art: { header: ART, capsule: ART, hero: ART },
  hours: 214,
  last: 'Today',
  sizeGb: 48.2,
  dl: 64,
}
const PEOPLE: SteamTileData['friends'] = [
  { id: 'a', name: 'Mika', status: 'ingame', game: 'Ashfall Protocol', gameArt: ART },
  { id: 'b', name: 'Yuki', status: 'online', avatar: ART },
  { id: 'c', name: 'Petro', status: 'away' },
  { id: 'd', name: 'Ines', status: 'busy' },
  { id: 'e', name: 'Kai', status: 'snooze' },
  { id: 'f', name: 'Ren', status: 'offline', ago: '2 h ago' },
]
const STEAM: [string, SteamTileData][] = [
  ['game', { view: 'game', game: GAME, state: 'idle', caption: 'hours' }],
  ['game-running', { view: 'game', game: GAME, state: 'running', noSession: true }],
  ['game-off', { view: 'game', game: GAME, state: 'notInstalled' }],
  ['now', { view: 'now', game: GAME, state: 'running', noSession: true, ach: { n: 18, m: 52 } }],
  ['now-idle', { view: 'now', game: GAME, state: 'idle' }],
  ['now-closed', { view: 'now' }],
  [
    'downloads',
    {
      view: 'downloads',
      game: GAME,
      state: 'downloading',
      dl: { pct: 40, speed: '18 MB/s', done: '1.4', total: '2.1 GB', queue: 2 },
    },
  ],
  ['status', { view: 'status', status: 'online', me: { id: 'me', name: 'You', status: 'online' } }],
  ['friend', { view: 'friend', friend: PEOPLE?.[0] }],
  ['friends', { view: 'friends', friends: PEOPLE }],
  ['online', { view: 'online', friends: PEOPLE }],
  [
    'ach',
    {
      view: 'ach',
      game: GAME,
      ach: {
        n: 18,
        m: 52,
        latest: [{ name: 'First Blood', rarity: 61 }],
        rarest: [{ name: 'Untouchable', rarity: 0.4 }],
      },
    },
  ],
  ['pulse', { view: 'pulse', game: GAME, players: '41 203', news: 'Patch 1.4 is live', date: '3 Oct' }],
  ['needkey', { view: 'friends', needKey: 'Friends' }],
]
for (const [n, d] of STEAM)
  add(`steam-${n}`, S('1x1', '2x1', '4x1', '1x2', '2x2', '4x2', '2x4', '4x4'), (t, b) => (
    <SteamWidget t={t} box={b} data={d} />
  ))

// ── weather
const WX: WeatherTileData['wx'] = {
  place: 'Berlin',
  cc: 'DE',
  upd: '11:00',
  now: { t: 4, feels: 1, k: 'overcast', hum: 85, wind: 7, prec: 0 },
  today: { hi: 7, lo: 2, rain: 0, rise: '07:15', set: '16:24' },
  hours: [
    [12, 4, 'overcast', 0, false],
    [13, 5, 'overcast', 0, false],
    [14, 6, 'overcast', 10, false],
    [15, 6, 'drizzle', 30, false],
    [16, 6, 'rain', 60, false],
    [17, 5, 'rain', 70, true],
    [18, 4, 'rain', 40, true],
    [19, 3, 'overcast', 20, true],
  ],
  days: [
    ['Today', 'rain', 7, 2, 60],
    ['Mon', 'fog', 5, 0, 10],
    ['Tue', 'rain', 4, 1, 70],
    ['Wed', 'overcast', 6, 2, 20],
    ['Thu', 'partly', 8, 3, 0],
  ],
  night: false,
}
const WXS: [string, WeatherTileData][] = [
  ['now', { view: 'now', state: 'ok', wx: WX }],
  ['now-scene', { view: 'now', state: 'ok', wx: WX, scene: true }],
  ['hours', { view: 'hours', state: 'ok', wx: WX }],
  ['days', { view: 'days', state: 'ok', wx: WX }],
  ['cast', { view: 'cast', state: 'ok', wx: WX }],
  ['stale', { view: 'now', state: 'stale', wx: WX }],
  ['refresh', { view: 'now', state: 'refreshing', wx: WX }],
  ['loading', { view: 'now', state: 'loading', wx: null }],
  ['nocity', { view: 'now', state: 'nocity', wx: null }],
  ['offline', { view: 'now', state: 'offline', wx: null }],
]
for (const [n, d] of WXS)
  add(`wx-${n}`, S('1x1', '2x1', '1x2', '2x2', '4x1', '4x2', '2x4', '4x4'), (t, b) => (
    <WeatherWidget t={t} box={b} data={d} />
  ))

// ── wave link
const CH = (id: string, name: string, glyph: string, p: number, s: number) => ({
  id,
  name,
  glyph,
  apps: [],
  mixes: { p: { level: p, muted: false }, s: { level: s, muted: id === 'web' } },
  effects: [],
})
const WAVE: WaveTileData = {
  view: 'mixer',
  conn: 'ok',
  mixes: [
    { id: 'p', name: 'Personal Mix', glyph: 'headphones', level: 80, muted: false },
    { id: 's', name: 'Stream Mix', glyph: 'podcasts', level: 65, muted: false },
  ],
  channels: [
    CH('sys', 'System', 'computer', 80, 40),
    CH('mic', 'Wave:XLR', 'mic', 70, 85),
    CH('game', 'Game', 'sports_esports', 65, 55),
    CH('music', 'Music', 'music_note', 30, 20),
    CH('web', 'Browser', 'public', 50, 0),
  ],
  outputs: [
    { id: 'hp', name: 'Speakers (2- Logitech G733 Gaming Headset)', glyph: '', level: 72, muted: false, mixId: 'p' },
    { id: 'obs', name: 'Speakers (Steam Streaming Speakers)', glyph: '', level: 100, muted: false, mixId: 's' },
  ],
  mic: {
    name: 'Wave:XLR',
    wave: true,
    muted: false,
    gain: 62,
    db: 75,
    bal: -20,
    lock: false,
    fx: [{ id: 'clip', name: 'Clipguard', on: true }],
  },
  main: 'hp',
  mix: 'p',
  step: 5,
}
const WAVES: [string, Partial<WaveTileData>][] = [
  ['mixer', {}],
  ['closed', { conn: 'closed' }],
]
for (const [n, x] of WAVES)
  add(`wave-${n}`, S('1x1', '2x1', '1x2', '2x2', '4x1', '4x2', '2x4', '4x4'), (t, b) => (
    <WaveWidget t={t} box={b} data={{ ...WAVE, ...x }} onInput={() => {}} />
  ))
const FADERS: [string, Partial<WaveTileData>][] = [
  ['fader-ch', { view: 'fader', fkind: 'ch', fid: 'game' }],
  ['fader-mix', { view: 'fader', fkind: 'mix', fid: 'p' }],
  ['fader-out', { view: 'fader', fkind: 'out', fid: 'hp' }],
  ['mic', { view: 'mic' }],
  ['outsw', { view: 'outsw' }],
]
for (const [n, x] of FADERS)
  add(`wave-${n}`, S('1x1', '2x1', '1x2', '1x3', '2x2', '4x1', '4x2'), (t, b) => (
    <WaveWidget t={t} box={b} data={{ ...WAVE, ...x }} onInput={() => {}} />
  ))
