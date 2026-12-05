// Collections that grow with the tile (canon «Tile sizing» §03, `tile-sizing.js` round 11): item size comes from the
// box, and they build at s = min(fit, max(1, cell / 74)) — a bigger cell shows more items, not just bigger ones.
// Zones: an item `tap:<i>` (its index in the whole list), pages `tap:page`.
import { playlistsB, playlistsReject, playlistsRoute } from './coversReal'
import { each, type Kind, L } from './kind'
import { EF, fits, I, kk, R, T, type TextNode, type TileNode, TZ, tw } from './nodes'
import { avatar, gridFit, type Member, PH, pageMark, paged, pager } from './parts'

const COLL = [
  'square:52:52',
  'square:114:114',
  'wide:114:52',
  'wide:238:114',
  'strip:176:52',
  'strip:238:52',
  'tall:52:114',
  'tall:114:176',
  'column:52:176',
]

export interface ScenesData {
  scenes: string[]
  /** Index on air (program) and in preview (studio mode). */
  live: number
  preview?: number
  page?: number
}

/** A scene's name on its plate, whole: 14 → the 11 floor in up to 3 lines, then one scrolling line (`T`). Bold runs
 * wide, so it sets in the middle 88 %. */
const sceneLabel = (x: number, y: number, w: number, h: number, nm: string, c: string): TextNode =>
  T(x + w * 0.06, y, w * 0.88, h, nm, {
    fw: 800,
    lc: Math.max(1, Math.min(3, Math.floor(h / (EF(0) * 1.15)))),
    ta: 'center',
    c,
  })
/** The plate width every name needs: each in ≤ 2 lines down to the 11 floor (bold runs wide → 88 %), + 10 inset. */
function nameNeed(names: string[]) {
  for (let w = 40; w <= 400; w += 2)
    if (names.every((nm) => [14, 13, 12, 11].some((fs) => fits(nm, w * 0.88, 99, fs, 2)))) return w + 10
  return 400
}

/** 4×4 and up (canon round 13 `K.scenes.old`): a list of wide rows, the tag on the right, pages below. */
function scenesOld(W: number, H: number, d: ScenesData): TileNode[] {
  const p = 10
  const g = 8
  const n = d.scenes.length
  const fitN = (hh: number) => Math.max(1, Math.floor((H - 2 * p - hh + g) / (44 + g)))
  const per = n > fitN(0) ? fitN(PH + 4) : n
  const pg = paged(d.scenes, per, d.page)
  const many = pg.pages > 1
  const rh = Math.min(64, (H - 2 * p - (many ? PH + 4 : 0) - (per - 1) * g) / per)
  const out: TileNode[] = []
  pg.items.forEach(({ it: nm, i }, k) => {
    const y = p + k * (rh + g)
    const air = i === d.live
    const prv = i === d.preview
    const fg = air ? 'var(--on-primary)' : 'var(--on)'
    const tag = air ? '● On air' : prv ? 'Preview' : ''
    const tgw = tag ? tw(tag, 12) + 6 : 0
    out.push(
      R(p, y, W - 2 * p, rh, air ? 'var(--primary)' : 'var(--s2)', 14, {
        sh: prv ? 'inset 0 0 0 2px var(--tertiary)' : undefined,
        hit: `tap:${i}`,
      }),
      T(p + 14, y, W - 2 * p - 28 - (tgw ? tgw + 10 : 0), rh, nm, { fs: 15, fw: 700, c: fg }),
    )
    if (tag)
      out.push(T(W - p - 14 - tgw, y, tgw, rh, tag, { fs: 12, fw: 700, ta: 'right', c: air ? fg : 'var(--tertiary)' }))
  })
  return many ? [...out, ...pager(p, H - p - PH, W - 2 * p, pg.pages, pg.cur)] : out
}

export const SCENES: Kind<ScenesData> = {
  name: 'OBS Scenes',
  grow: 'stretch',
  realText: true,
  route: (fw, fh) => (fw >= 4 && fh >= 4 ? 'old' : null),
  old: scenesOld,
  d: {
    scenes: ['Starting soon', 'Gameplay', 'Just chatting', 'BRB', 'Webcam full', 'Desktop', 'Ending', 'Intermission'],
    live: 1,
    preview: 3,
  },
  // Columns as wide as the names need, extra height to rows, then pages; a name too long even then scrolls.
  layouts: each('grid', COLL, (W, H, d, c) => {
    const p = 6
    const need = Math.max(nameNeed(d.scenes), TZ())
    const avail = W - 2 * p
    const minW = avail >= need ? need : avail >= 72 * kk() ? avail : TZ()
    const G = gridFit(W, H, d.scenes.length, minW, TZ(), p, 6)
    const pg = paged(d.scenes, G.per, d.page)
    const out: TileNode[] = []
    pg.items.forEach(({ it: nm, i }, k) => {
      const x = G.x0 + (k % G.cols) * (G.iw + 6)
      const y = G.y0 + Math.floor(k / G.cols) * (G.ih + 6)
      const air = i === d.live
      const prv = i === d.preview
      const tag = G.ih >= 64 && G.iw >= 84
      const fg = air ? 'var(--on-primary)' : 'var(--on)'
      out.push(
        R(x, y, G.iw, G.ih, air ? 'var(--primary)' : 'var(--s2)', Math.min(c.R - p, 14), {
          sh: prv ? 'inset 0 0 0 2px var(--tertiary)' : undefined,
          hit: `tap:${i}`,
        }),
      )
      if (tag && (air || prv))
        out.push(
          T(x + 8, y + 5, G.iw - 16, 18, air ? '● On air' : 'Preview', {
            fw: 800,
            c: air ? 'var(--on-primary)' : 'var(--tertiary)',
          }),
        )
      out.push(sceneLabel(x + 5, y + (tag ? 24 : 3), G.iw - 10, G.ih - (tag ? 28 : 6), nm, fg))
    })
    return [...out, ...pageMark(W, H, G, p, pg.cur)]
  }),
}

/** A cover's extras: Spotify's specials (drawn from tokens), a status glyph (a Steam game running), dimmed (not
 * installed), a progress 0–1 along its foot (downloading). */
export interface CoverMark {
  sp?: 'liked' | 'dj'
  g?: string
  dim?: boolean
  pct?: number
}
/** A cover: its name, a hue for the placeholder art, the picture when there is one (a URL / data URI), its marks. */
export type Playlist = [string, number, string?, CoverMark?]
export interface CoversData {
  items: Playlist[]
  /** Cover height ÷ width — Steam's portrait art is 1.5; default square. */
  aspect?: number
  /** The item playing now (an equaliser badge on it) and the page shown when they don't all fit. */
  playing?: number
  page?: number
  /** The mosaic (round 16, a tile setting): covers 1–3 units square by a per-item hash, from 2×2. */
  mosaic?: boolean
}
export const PLAYLISTS: Kind<CoversData> = {
  name: 'Spotify Playlists',
  grow: 'stretch',
  real: playlistsB,
  route: playlistsRoute,
  reject: playlistsReject,
  d: {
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
  // The engine draws every footprint (`playlistsB`): these only size the tile.
  layouts: each('even', COLL),
}
export interface VoiceData {
  channel: string
  members: Member[]
}
/** Avatars never below 28 real (initials ≥ 11 real); the rest becomes a "+N" chip. Zones: a face `tap:<i>`, the chip
 * `tap:more`. The header reads `channel` (the caller may put who's speaking there). */
function voice(W: number, H: number, d: VoiceData): TileNode[] {
  const p = 10
  const g = 10
  const hh = 28
  const aMin = 28 * kk()
  const n0 = d.members.length
  let best: { a: number; cols: number; rows: number; n: number; tot: number } | null = null
  for (let n = n0; n >= 1 && !best; n--) {
    const tot = n < n0 ? n + 1 : n
    for (let cols = 1; cols <= tot; cols++) {
      const rows = Math.ceil(tot / cols)
      const a = Math.min((W - 2 * p - (cols - 1) * g) / cols, (H - 2 * p - hh - (rows - 1) * g) / rows)
      if (a >= aMin && (!best || a > best.a)) best = { a, cols, rows, n, tot }
    }
  }
  const out: TileNode[] = [
    I(p, p + 2, 18, 'graphic_eq', 'var(--ok)'),
    T(W - p - 34, p - 2, 34, 24, String(n0), { mono: true, fw: 700, ta: 'right' }),
  ]
  const gw0 = W - 2 * p - 60
  if (fits(d.channel, gw0, 24, 14)) out.push(T(p + 24, p - 2, gw0, 24, d.channel, { fw: 700, c: 'var(--on-var)' }))
  if (!best) return out
  const a = Math.min(best.a, 140)
  const x0 = (W - (best.cols * a + (best.cols - 1) * g)) / 2
  const y0 = p + hh + (H - 2 * p - hh - (best.rows * a + (best.rows - 1) * g)) / 2
  for (let i = 0; i < best.tot; i++) {
    const x = x0 + (i % best.cols) * (a + g)
    const y = y0 + Math.floor(i / best.cols) * (a + g)
    // Each face is a button (the member's volume sheet); the chip opens the ones that didn't fit.
    if (i < best.n) out.push(...avatar(x, y, a, d.members[i]), R(x, y, a, a, 'transparent', 0, { hit: `tap:${i}` }))
    else
      out.push(
        R(x, y, a, a, 'var(--s2)', a / 2, { hit: 'tap:more' }),
        T(x, y, a, a, `+${n0 - best.n}`, { mono: true, fs: Math.round(a * 0.36), fw: 700, ta: 'center' }),
      )
  }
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
  layouts: [
    // 1×1: whoever is speaking (else the first).
    L('speaker', 'square', 52, 52, (W, H, d) => {
      const sp = d.members.find((m) => m[2]) ?? d.members[0]
      const a = Math.min(W, H) - 16
      return sp ? avatar((W - a) / 2, (H - a) / 2, a, sp) : []
    }),
    ...each('fit', ['square:114:114', 'wide:238:114', 'tall:114:176'], voice),
  ],
}
