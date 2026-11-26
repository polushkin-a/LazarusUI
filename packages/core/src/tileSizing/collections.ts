// Collections that grow with the tile (canon «Tile sizing» §03): item size comes from the box — the grid finds how
// many of the minimum item fit and stretches them evenly; pages when they don't. Single items scale their art.
import { each, type Kind, L } from './kind'
import { I, R, T, type TileNode, textW } from './nodes'
import { avatar, dots, GR, gridFit, type Member, ON_ART } from './parts'

const SHAPES5 = ['square:114:114', 'wide:238:114', 'strip:238:52', 'tall:114:176', 'column:52:176']
const initials = (s: string) =>
  s
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()

export interface ScenesData {
  scenes: string[]
  /** Index on air (program) and in preview (studio mode). */
  live: number
  preview?: number
}
export const SCENES: Kind<ScenesData> = {
  name: 'OBS Scenes',
  d: {
    scenes: ['Starting soon', 'Gameplay', 'Just chatting', 'BRB', 'Webcam full', 'Desktop', 'Ending', 'Intermission'],
    live: 1,
    preview: 3,
  },
  layouts: each('grid', SHAPES5, (W, H, d, c) => {
    const G = gridFit(W, H, d.scenes.length, H > W * 2.75 ? 38 : 72, 40, 7, 6)
    const narrow = G.iw < 64
    const out: TileNode[] = []
    d.scenes.slice(0, G.per).forEach((nm, i) => {
      const x = G.x0 + (i % G.cols) * (G.iw + 6)
      const y = G.y0 + Math.floor(i / G.cols) * (G.ih + 6)
      const air = i === d.live
      const prv = i === d.preview
      const big = G.ih >= 64 && G.iw >= 90
      out.push(
        R(x, y, G.iw, G.ih, air ? 'var(--primary)' : 'var(--s2)', Math.min(c.R - 7, 14), {
          sh: prv ? 'inset 0 0 0 2px var(--tertiary)' : undefined,
          hit: `tap:${i}`,
        }),
      )
      if ((air || prv) && big)
        out.push(
          T(x + 8, y + 4, G.iw - 16, 18, air ? '● On air' : 'Preview', {
            fw: 800,
            c: air ? 'var(--on-primary)' : 'var(--tertiary)',
          }),
        )
      out.push(
        T(x + 4, y + (big ? 22 : 2), G.iw - 8, G.ih - (big ? 26 : 4), narrow ? initials(nm) : nm, {
          fw: 800,
          lc: big ? 3 : 2,
          ta: 'center',
          mono: narrow,
          fs: narrow ? 15 : 14,
          c: air ? 'var(--on-primary)' : 'var(--on)',
        }),
      )
    })
    if (G.dh) out.push(...dots(W, H - 13, G.pages, 0))
    return out
  }),
}

/** A playlist: name and a cover hue (no image), or the two Spotify specials. */
export type Playlist = [string, number]
function cover(x: number, y: number, s: number, nm: string, hue: number, r: number): TileNode[] {
  if (nm === 'Liked Songs')
    return [R(x, y, s, s, 'var(--primary)', r), I(x + s * 0.3, y + s * 0.3, s * 0.4, 'favorite', 'var(--on-primary)')]
  if (nm === 'DJ')
    return [R(x, y, s, s, 'var(--tc)', r), I(x + s * 0.3, y + s * 0.3, s * 0.4, 'graphic_eq', 'var(--tertiary)')]
  return [R(x, y, s, s, GR(hue), r)]
}
/** Names under the covers from this cover size (decision 2026-11-26). */
export const NAMED_COVER = 96

export const PLAYLISTS: Kind<Playlist[]> = {
  name: 'Spotify Playlists',
  d: [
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
  layouts: each('even', SHAPES5, (W, H, d) => {
    // Covers that come out 96+ make room for a name row under them (if they stay 96+ with it).
    const plain = gridFit(W, H, d.length, 40, 40, 7, 6, 1)
    const named = gridFit(W, H, d.length, 40, 60, 7, 6, (NAMED_COVER + 20) / NAMED_COVER)
    const nm = plain.iw >= NAMED_COVER && named.iw >= NAMED_COVER
    const G = nm ? named : plain
    const out: TileNode[] = []
    d.slice(0, G.per).forEach(([name, h], i) => {
      const x = G.x0 + (i % G.cols) * (G.iw + 6)
      const y = G.y0 + Math.floor(i / G.cols) * (G.ih + 6)
      out.push(...cover(x, y, G.iw, name, h, Math.min(10, G.iw * 0.16)))
      out.push(R(x, y, G.iw, G.ih, 'transparent', 0, { hit: `tap:${i}` }))
      if (nm) out.push(T(x, y + G.iw + 2, G.iw, 18, name, { fw: 700, ta: 'center' }))
    })
    if (G.dh) out.push(...dots(W, H - 13, G.pages, 0))
    return out
  }),
}

export interface VoiceData {
  channel: string
  members: Member[]
}
function voice(W: number, H: number, d: VoiceData): TileNode[] {
  const p = 10
  const g = 10
  const hh = 28
  const n = d.members.length
  let best = { a: 0, cols: 1, rows: 1 }
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    const a = Math.min((W - 2 * p - (cols - 1) * g) / cols, (H - 2 * p - hh - (rows - 1) * g) / rows)
    if (a > best.a) best = { a, cols, rows }
  }
  const a = Math.min(best.a, 140)
  const x0 = (W - (best.cols * a + (best.cols - 1) * g)) / 2
  const y0 = p + hh + (H - 2 * p - hh - (best.rows * a + (best.rows - 1) * g)) / 2
  const room = W - 2 * p - 60
  const out: TileNode[] = [
    I(p, p + 2, 18, 'graphic_eq', 'var(--ok)'),
    T(p + 24, p - 2, Math.max(0, room), 24, textW(d.channel, 14) <= room ? d.channel : '', {
      fw: 700,
      c: 'var(--on-var)',
    }),
    T(W - p - 34, p - 2, 34, 24, String(n), { mono: true, fw: 700, ta: 'right' }),
  ]
  d.members.forEach((m, i) => {
    out.push(...avatar(x0 + (i % best.cols) * (a + g), y0 + Math.floor(i / best.cols) * (a + g), a, m))
  })
  return out
}
export const VOICE: Kind<VoiceData> = {
  name: 'Discord Voice grid',
  d: {
    channel: 'General',
    members: [
      ['S', 190, true],
      ['Y', 150],
      ['D', 22, false, true],
    ],
  },
  layouts: each('fit', ['square:114:114', 'wide:238:114', 'tall:114:176'], voice),
}

export interface FriendData {
  ini: string
  hue: number
  name: string
  st: string
  game: string
}
const online = (x: number, y: number, a: number) =>
  R(x, y, a * 0.24, a * 0.24, 'var(--ok)', a * 0.12, { sh: '0 0 0 3px var(--s1)' })
export const FRIEND: Kind<FriendData> = {
  name: 'Steam Friend',
  d: { ini: 'K', hue: 265, name: 'Kestrel', st: 'In game', game: 'Hollow Reach' },
  layouts: [
    L('square', 'square', 114, 114, (W, H, d) => {
      const a = Math.min(W, H) - 54
      return [
        ...avatar((W - a) / 2, 8, a, [d.ini, d.hue]),
        online((W + a) / 2 - a * 0.26, 8 + a * 0.74, a),
        T(8, a + 12, W - 16, 20, d.name, { fw: 800, ta: 'center' }),
        T(8, a + 30, W - 16, 18, d.game, { c: 'var(--ok)', ta: 'center' }),
      ]
    }),
    L('wide', 'wide', 238, 114, (W, H, d) => {
      const a = H - 20
      return [
        ...avatar(10, 10, a, [d.ini, d.hue]),
        online(10 + a * 0.74, 10 + a * 0.74, a),
        T(a + 22, H / 2 - 32, W - a - 32, 24, d.name, { fs: 18, fw: 800 }),
        T(a + 22, H / 2 - 6, W - a - 32, 18, d.st, { c: 'var(--ok)' }),
        T(a + 22, H / 2 + 14, W - a - 32, 24, d.game, { c: 'var(--on-var)' }),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, _H, d) => {
      const a = W - 28
      return [
        ...avatar(14, 12, a, [d.ini, d.hue]),
        online(14 + a * 0.74, 12 + a * 0.74, a),
        T(8, a + 18, W - 16, 22, d.name, { fs: 16, fw: 800, ta: 'center' }),
        T(8, a + 40, W - 16, 18, d.st, { c: 'var(--ok)', ta: 'center' }),
        T(8, a + 58, W - 16, 18, d.game, { c: 'var(--on-var)', ta: 'center' }),
      ]
    }),
  ],
}

export interface GameData {
  name: string
  hrs: string
}
const title = (s: string) => s.toUpperCase()
export const GAME: Kind<GameData> = {
  name: 'Steam Game',
  d: { name: 'Hollow Reach', hrs: '214 h' },
  layouts: [
    L('square', 'square', 114, 114, (W, H, d, c) => [
      R(6, 6, W - 12, H - 40, GR(280), c.R - 6),
      T(14, H * 0.25, W - 28, 30, title(d.name), { fs: 15, fw: 800, ta: 'center', c: ON_ART, ls: 0.04, lc: 2 }),
      R(W - 62, H - 66, 50, 22, 'rgba(10,10,12,0.55)', 11),
      T(W - 62, H - 66, 50, 22, d.hrs, { mono: true, fw: 700, ta: 'center', c: ON_ART }),
      T(10, H - 30, W - 20, 24, d.name, { fw: 700 }),
    ]),
    L('wide', 'wide', 238, 114, (W, H, d, c) => {
      const aw = Math.min(W - 12, (H - 40) * 2.14)
      const ah = aw / 2.14
      return [
        R((W - aw) / 2, 6, aw, ah, GR(280), c.R - 6),
        T((W - aw) / 2 + 10, 6, aw - 20, ah, title(d.name), {
          fs: 16,
          fw: 800,
          ta: 'center',
          c: ON_ART,
          ls: 0.02,
          lc: 2,
        }),
        T(12, H - 30, W - 90, 24, d.name, { fw: 700 }),
        T(W - 78, H - 30, 66, 24, d.hrs, { mono: true, c: 'var(--on-var)', ta: 'right' }),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, H, d, c) => {
      const ah = Math.min(H - 40, (W - 12) * 1.5)
      const aw = ah / 1.5
      return [
        R((W - aw) / 2, 6, aw, ah, GR(280), c.R - 6),
        T((W - aw) / 2 + 8, 6 + ah * 0.55, aw - 16, ah * 0.4, title(d.name), {
          fs: 15,
          fw: 800,
          ta: 'center',
          c: ON_ART,
          lc: 2,
          ls: 0.04,
        }),
        T(8, H - 30, W - 16, 24, `${d.hrs} played`, { mono: true, c: 'var(--on-var)', ta: 'center' }),
      ]
    }),
  ],
}

/** An action tile: what it does, its target, its glyph. */
export type ActionData = [string, string, string]
export const ACTION: Kind<ActionData> = {
  name: 'Action',
  d: ['Launch application', 'OBS Studio', 'rocket_launch'],
  layouts: [
    L('compact', 'square', 52, 52, (W, H, d) => [I((W - 26) / 2, (H - 26) / 2, 26, d[2], 'var(--primary)')]),
    L('full', 'square', 114, 114, (W, H, d) => [
      R((W - 48) / 2, H / 2 - 38, 48, 48, 'var(--pc)', 16),
      I((W - 28) / 2, H / 2 - 28, 28, d[2], 'var(--on-pc)'),
      T(8, H / 2 + 16, W - 16, 36, d[1], { fw: 700, ta: 'center', lc: 2, ai: 'flex-start' }),
    ]),
    L('wide', 'wide', 114, 52, (W, H, d) => [
      I(10, (H - 24) / 2, 24, d[2], 'var(--primary)'),
      T(42, 0, W - 50, H, d[1], { fw: 700, lc: 2 }),
    ]),
    L('strip', 'strip', 176, 52, (W, _H, d) => [
      R(6, 6, 40, 40, 'var(--pc)', 14),
      I(15, 15, 22, d[2], 'var(--on-pc)'),
      T(56, 6, W - 66, 20, d[1], { fw: 700 }),
      T(56, 26, W - 66, 20, d[0], { c: 'var(--on-var)' }),
    ]),
  ],
}
