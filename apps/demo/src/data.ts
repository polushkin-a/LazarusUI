import type { FeedItem, VoiceUser } from '@lazarus-ui/native'

/** A deterministic wavy history around `base` — stands in for a live reading's recent window. */
export const wave = (base: number, amp: number, n = 40) =>
  Array.from({ length: n }, (_, i) => base + amp * (Math.sin(i * 0.45) * 0.8 + Math.sin(i * 1.9) * 0.25))

export const USERS: VoiceUser[] = [
  { id: 'you', name: 'You', self: true, volume: 100 },
  { id: 'sasha', name: 'Sasha Ptaki', speaking: true, volume: 100 },
  { id: 'dmitri', name: 'Dmitri', volume: 100 },
  { id: 'milo', name: 'Milo', volume: 100, muted: true },
  { id: 'nadia', name: 'Nadia Ruiz', volume: 100 },
]
export const BOOSTED: VoiceUser[] = USERS.map((u) => ({
  ...u,
  volume: ({ sasha: 175, dmitri: 60, milo: 0, nadia: 145 } as Record<string, number>)[u.id] ?? 100,
}))
export const NINE: VoiceUser[] = [
  ...USERS,
  { id: 'kira', name: 'Kira' },
  { id: 'arto', name: 'Arto' },
  { id: 'rhea', name: 'Rhea' },
  { id: 'tomas', name: 'Tomas', muted: true },
]

const ago = (min: number) => Date.now() - min * 60_000
export const FEED: FeedItem[] = [
  { title: 'Kira in #clips', name: 'Kira', body: '@you that clutch was unreal', at: ago(0) },
  { title: 'Dmitri sent a DM', name: 'Dmitri', body: 'ready for ranked?', at: ago(2) },
  { title: 'Sasha in #general', name: 'Sasha', body: '@everyone scrims at 9', at: ago(14) },
  { title: 'Nadia replied in #builds', name: 'Nadia', body: 'try undervolting', at: ago(60) },
]

/** A small gradient square standing in for an app icon / custom emoji image. */
export const ART =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%23e3a8d8'/><stop offset='1' stop-color='%23a98ff0'/></linearGradient></defs><rect width='40' height='40' rx='12' fill='url(%23g)'/></svg>"
export const POG =
  "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='%23e3a8d8'/><stop offset='1' stop-color='%23a98ff0'/></linearGradient></defs><rect width='40' height='40' rx='10' fill='url(%23g)'/><text x='20' y='24' font-size='10' font-weight='800' font-family='monospace' fill='%231d1629' text-anchor='middle'>POG</text></svg>"

export const NP = {
  track: 'Midnight Drive',
  artist: 'Night Sequence',
  album: 'Neon Hours · 2025',
  pos: 101,
  len: 243,
  playing: true,
}
export const LYRICS = [
  'City lights in the rear view',
  'Engine humming low and slow',
  'Every signal turning green now',
  'Nowhere else we need to go',
  'Hold the wheel and hold the moment',
]

/** A small dashboard for the grid demos. */
export interface DemoItem {
  key: string
  x: number
  y: number
  w: number
  h: number
  kind: 'temp' | 'load' | 'fps' | 'graph' | 'gauge' | 'launch' | 'mute' | 'clock' | 'vbar'
  label: string
}
export const DASH: DemoItem[] = [
  { key: 'fps', x: 0, y: 0, w: 2, h: 2, kind: 'fps', label: 'FPS' },
  { key: 'cpu', x: 2, y: 0, w: 2, h: 1, kind: 'temp', label: 'CPU temp' },
  { key: 'gpu', x: 2, y: 1, w: 2, h: 1, kind: 'load', label: 'GPU load' },
  { key: 'ft', x: 0, y: 2, w: 4, h: 2, kind: 'graph', label: 'Frame time' },
  { key: 'mute', x: 0, y: 4, w: 1, h: 1, kind: 'mute', label: 'Mute' },
  { key: 'cs2', x: 1, y: 4, w: 1, h: 1, kind: 'launch', label: 'CS2' },
  { key: 'clock', x: 2, y: 4, w: 2, h: 1, kind: 'clock', label: 'Clock' },
  { key: 'gauge', x: 0, y: 5, w: 2, h: 2, kind: 'gauge', label: 'GPU temp' },
  { key: 'ram', x: 2, y: 5, w: 1, h: 3, kind: 'vbar', label: 'RAM' },
  { key: 'vram', x: 3, y: 5, w: 1, h: 3, kind: 'vbar', label: 'VRAM' },
  { key: 'cpu2', x: 0, y: 8, w: 2, h: 1, kind: 'load', label: 'CPU load' },
  { key: 'disc', x: 2, y: 8, w: 2, h: 1, kind: 'launch', label: 'Discord' },
]

/** Which footprints each demo tile may take (drives the resize arrows). */
export const SIZES: Record<DemoItem['kind'], [number, number][]> = {
  temp: [
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  load: [
    [2, 1],
    [3, 1],
    [4, 1],
    [2, 2],
  ],
  fps: [
    [1, 1],
    [2, 1],
    [2, 2],
  ],
  graph: [
    [2, 2],
    [3, 2],
    [4, 2],
    [4, 3],
  ],
  gauge: [
    [2, 2],
    [3, 3],
  ],
  launch: [
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 1],
    [2, 2],
  ],
  mute: [
    [1, 1],
    [2, 1],
  ],
  clock: [
    [1, 1],
    [2, 1],
    [2, 2],
    [4, 2],
  ],
  vbar: [
    [1, 2],
    [1, 3],
    [1, 4],
  ],
}
