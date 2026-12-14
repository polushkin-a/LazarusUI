// Sample data for every sizing-engine kind: demo and test data only. The library never imports this module; the
// demo app and the tests do (`@lazarus-ui/tiles/samples`). Every word here is a sample, not UI text.
import { type Kind, KINDS, type KindId } from '../engine/tileSizing'
import type { MetricData } from '../engine/tileSizing/metrics'

const SPK = [0.42, 0.5, 0.46, 0.58, 0.55, 0.63, 0.6, 0.7, 0.62, 0.68, 0.66, 0.74, 0.7, 0.78]
const FTG = [0.28, 0.3, 0.27, 0.33, 0.29, 0.31, 0.62, 0.3, 0.28, 0.34, 0.3, 0.29, 0.32, 0.3, 0.27, 0.52, 0.31, 0.29]

export const FRAMETIME: MetricData = { label: 'Frametime', val: '6.9', u: 'ms', sub: 'max', sv: '14.2', hist: SPK }
export const GPU_LOAD: MetricData = {
  label: 'GPU load',
  val: '71',
  u: '%',
  f: 0.71,
  mark: 0.9,
  sub: 'Mark at 90%, no alert',
}
export const GPU_TEMP: MetricData = { label: 'GPU temp', val: '77', u: '°C', f: 77 / 95, sub: 'limit 88°' }

const CH: [string, string, number, boolean?][] = [
  ['System', 'desktop_windows', 0.72],
  ['Mic', 'mic', 0.55],
  ['Game', 'sports_esports', 0.8],
  ['Music', 'music_note', 0.35],
  ['Browser', 'public', 0.6, true],
  ['Voice chat', 'forum', 0.9],
]

/** One sample per kind, keyed as `KINDS`. */
export const KIND_SAMPLES = {
  slider: { name: 'Spotify', g: 'music_note', v: 0.64, val: '64' },
  mixer: { channels: CH.map(([n, g, v, m]) => ({ name: n, g, v, val: String(Math.round(v * 100)), muted: !!m })) },
  mic: {
    name: 'Wave:XLR',
    gain: 32,
    gmax: 75,
    mix: 0.4,
    locked: true,
    muted: false,
    lv: [0.64, 0.6],
    fx: [
      ['Noise removal', 'noise_aware', true],
      ['Compressor', 'compress', true],
      ['Low cut', 'filter_alt', false],
      ['Clipguard', 'shield', true],
    ],
  },
  value: FRAMETIME,
  graph: { ...FRAMETIME, hist: FTG, warnAt: 16.7 / 24, warnTxt: '16.7', axis: ['24', '0'], avg: '7.1' },
  bar: GPU_LOAD,
  speedo: GPU_TEMP,
  scenes: {
    scenes: ['Starting soon', 'Gameplay', 'Just chatting', 'BRB', 'Webcam full', 'Desktop', 'Ending', 'Intermission'],
    live: 1,
    preview: 3,
  },
  playlists: {
    items: [
      ['Liked Songs', 280],
      ['DJ', 200],
      ['Daily Mix 1', 20],
      ['Discover Weekly', 150],
      ['Night drive', 300],
      ['Lo-fi focus', 90],
      ['This Is Kavinsky', 330],
      ['Synthwave Radio', 260],
      ['Release Radar', 120],
      ['Daily Mix 2', 45],
      ['On repeat', 0],
      ['Gym', 60],
    ],
    playing: 4,
  },
  voice: {
    channel: 'General',
    members: [
      ['S', 190, true],
      ['Y', 150],
      ['D', 22, false, true],
    ],
  },
  friend: { ini: 'K', hue: 265, name: 'Kestrel', st: 'In game', game: 'Hollow Reach' },
  game: { name: 'Hollow Reach', hrs: '214 h' },
  action: ['Launch application', 'OBS Studio', 'rocket_launch'],
  nowPlaying: {
    title: 'Midnight City',
    artist: 'M83',
    album: "Hurry Up, We're Dreaming",
    player: 'Spotify',
    pos: 83,
    len: 243,
    playing: true,
    shuffle: false,
    repeat: 'all',
    like: true,
  },
  lyrics: {
    lines: [
      'City lights in the rear view',
      'Engine humming low and slow',
      'Every signal turning green now',
      'Nowhere else we need to go',
      'Hold the wheel and hold the moment',
      'Midnight drive, the road is ours',
    ],
    at: 2,
  },
  weather: {
    view: 'now',
    place: 'Lisbon',
    cc: 'PT',
    upd: '14:05',
    t: 21,
    feels: 19,
    cond: 'Partly cloudy',
    g: 'partly_cloudy_day',
    hi: 24,
    lo: 15,
    rain: 40,
    wind: '14 km/h',
    hum: 62,
    rise: '07:12',
    set: '20:41',
    hours: [
      ['Now', 21, 'partly_cloudy_day', 0],
      ['15', 22, 'sunny', 0],
      ['16', 22, 'sunny', 0],
      ['17', 21, 'partly_cloudy_day', 10],
      ['18', 19, 'cloud', 20],
      ['19', 18, 'rainy', 40],
      ['20', 17, 'rainy', 60],
      ['21', 16, 'cloud', 20],
      ['22', 15, 'cloud', 10],
      ['23', 15, 'bedtime', 0],
    ],
    days: [
      ['Today', 'partly_cloudy_day', 24, 15, 40],
      ['Fri', 'sunny', 26, 16, 0],
      ['Sat', 'rainy', 20, 14, 70],
      ['Sun', 'cloud', 19, 13, 30],
      ['Mon', 'sunny', 23, 14, 0],
      ['Tue', 'partly_cloudy_day', 22, 15, 10],
      ['Wed', 'rainy', 18, 12, 80],
    ],
  },
  clock: { time: '21:41', date: 'Thu, 4 Dec' },
  net: {
    label: 'Network',
    down: '12.4',
    du: 'MB/s',
    up: '0.8',
    uu: 'MB/s',
    hd: [0.2, 0.35, 0.3, 0.6, 0.8, 0.55, 0.7, 0.9, 0.65, 0.5, 0.75, 0.6],
    hu: [0.05, 0.1, 0.08, 0.12, 0.2, 0.1, 0.15, 0.1, 0.18, 0.12, 0.1, 0.14],
  },
} as const satisfies Record<KindId, unknown>

type Sampled = { [K in KindId]: (typeof KINDS)[K] extends Kind<infer D> ? Kind<D> : never }
/** `KINDS` with each kind's sample as its data. */
export const SAMPLE_KINDS = Object.fromEntries(
  (Object.keys(KINDS) as KindId[]).map((k) => [k, { ...KINDS[k], d: KIND_SAMPLES[k] }]),
) as unknown as Sampled
