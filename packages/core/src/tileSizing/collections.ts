// Collections that grow with the tile (canon «Tile sizing» §03, `tile-sizing.js` round 11): item size comes from the
// box, and they build at s = min(fit, max(1, cell / 74)) — a bigger cell shows more items, not just bigger ones.
// Zones: an item `tap:<i>` (its index in the whole list), pages `tap:page`.
import { each, type Kind, L } from './kind'
import { EF, fits, I, kk, nLines, R, T, type TextNode, type TileNode, TZ, tw } from './nodes'
import { avatar, GR, gridFit, type Member, pageMark, paged, pbar } from './parts'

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

/** A scene's name on its plate: 14 → the 11 floor in up to 3 lines; then, on a plate ≥ 72 real, one line with an
 * ellipsis; else its initials (two mono letters always fit a 40-real plate). */
function sceneLabel(x: number, y: number, w: number, h: number, nm: string, c: string, noIni: boolean): TextNode {
  for (let fs = 14; fs >= Math.min(11, Math.ceil(11 * kk())); fs--) {
    const f = EF(fs)
    if (f > fs + 0.01) break
    const lc = Math.max(1, Math.min(3, Math.floor(h / (f * 1.15))))
    if (fits(nm, w * 0.88, h, fs, lc))
      return T(x, y, w, h, nm, { fs, fw: 800, lc: nLines(nm, w * 0.88, f), ta: 'center', c })
  }
  if (noIni) return T(x, y, w, h, nm, { fs: Math.min(11, Math.ceil(11 * kk())), fw: 800, ta: 'center', c })
  const ws = nm.split(' ')
  const ini = (ws.length > 1 ? ws.map((s) => s[0]).join('') : nm).slice(0, 2).toUpperCase()
  return T(x, y, w, h, ini, { fs: 15, fw: 800, ta: 'center', mono: true, c })
}
/** The plate width every name needs: each in ≤ 2 lines down to the 11 floor (bold runs wide → 88 %), + 10 inset. */
function nameNeed(names: string[]) {
  for (let w = 40; w <= 400; w += 2)
    if (names.every((nm) => [14, 13, 12, 11].some((fs) => fits(nm, w * 0.88, 99, fs, 2)))) return w + 10
  return 400
}

export const SCENES: Kind<ScenesData> = {
  name: 'OBS Scenes',
  grow: 'stretch',
  d: {
    scenes: ['Starting soon', 'Gameplay', 'Just chatting', 'BRB', 'Webcam full', 'Desktop', 'Ending', 'Intermission'],
    live: 1,
    preview: 3,
  },
  // Columns as wide as the names need, extra height to rows, then pages; initials only below a 72-real single column.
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
      out.push(sceneLabel(x + 5, y + (tag ? 24 : 3), G.iw - 10, G.ih - (tag ? 28 : 6), nm, fg, G.iw >= 72 * kk()))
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
}
/** One cover: the picture, or (none) Spotify's two specials, or the placeholder hue; the playing one wears a badge. */
function cover(x: number, y: number, w: number, h: number, it: Playlist, r: number, hit: string, playing: boolean) {
  const [nm, hue, img, mk = {}] = it
  const g = Math.min(w, h) * 0.4
  const op = mk.dim ? 0.45 : 1
  const out: TileNode[] = img
    ? [R(x, y, w, h, 'var(--s2)', r, { hit, img, op })]
    : mk.sp === 'liked' || nm === 'Liked Songs'
      ? [
          R(x, y, w, h, 'var(--primary)', r, { hit }),
          I(x + (w - g) / 2, y + (h - g) / 2, g, 'favorite', 'var(--on-primary)'),
        ]
      : mk.sp === 'dj' || nm === 'DJ'
        ? [
            R(x, y, w, h, 'var(--tc)', r, { hit }),
            I(x + (w - g) / 2, y + (h - g) / 2, g, 'graphic_eq', 'var(--tertiary)'),
          ]
        : [R(x, y, w, h, GR(hue), r, { hit, op })]
  const badge = playing ? 'graphic_eq' : mk.g
  if (badge) {
    const b = Math.max(16, Math.min(28, w * 0.3))
    out.push(
      R(x + w - b - 4, y + 4, b, b, 'var(--primary)', b / 2, { sh: '0 0 0 2px var(--s1)' }),
      I(x + w - b - 4 + b * 0.2, y + 4 + b * 0.2, b * 0.6, badge, 'var(--on-primary)'),
    )
  }
  if (mk.pct !== undefined) {
    const bh = Math.max(4, h * 0.04)
    out.push(...pbar(x + 6, y + h - bh - 6, w - 12, bh, mk.pct))
  }
  return out
}
/** Names under the covers from this cover size, real px (decision 2026-11-26). */
export const NAMED_COVER = 96

/** The column count that gives the largest covers with every item on one page, names under them from 96 real (a
 * two-line box kept in the grid). Only when even that drops covers under 40 real does it page. */
function covers(W: number, H: number, d: CoversData, s: number): TileNode[] {
  const p = 6
  const g = 6
  const A = d.aspect ?? 1
  const n = d.items.length
  const lh = 2 * EF(14) * 1.2 + 4
  const m40 = 40 * kk()
  type Fit = { cols: number; rows: number; sz: number; lab: number }
  let bare: Fit | null = null
  let named: Fit | null = null
  for (let cols = 1; cols <= n; cols++) {
    const rows = Math.ceil(n / cols)
    for (const lab of [lh, 0]) {
      const sz = Math.min((W - 2 * p - (cols - 1) * g) / cols, ((H - 2 * p - (rows - 1) * g) / rows - lab) / A)
      const o = { cols, rows, sz, lab }
      if (lab) {
        if (sz * s >= NAMED_COVER && (!named || sz > named.sz)) named = o
      } else if (!bare || sz > bare.sz) bare = o
    }
  }
  const best = named ?? bare
  const out: TileNode[] = []
  if (best && best.sz >= m40) {
    const { cols, rows, sz, lab } = best
    const ch = sz * A
    const gx = (W - 2 * p - cols * sz) / Math.max(1, cols - 1)
    const gy = (H - 2 * p - rows * (ch + lab)) / Math.max(1, rows - 1)
    const sx = Math.min(gx, Math.max(g, sz * 0.12))
    const sy = Math.min(gy, Math.max(g, sz * 0.12))
    const x0 = (W - (cols * sz + (cols - 1) * sx)) / 2
    const y0 = (H - (rows * (ch + lab) + (rows - 1) * sy)) / 2
    d.items.forEach((it, i) => {
      const x = x0 + (i % cols) * (sz + sx)
      const y = y0 + Math.floor(i / cols) * (ch + lab + sy)
      out.push(...cover(x, y, sz, ch, it, Math.min(10, sz * 0.16), `tap:${i}`, i === d.playing))
      if (!lab) return
      // Capped at 14 real; smaller until the longest word fits.
      const nm = it[0]
      let fs = Math.min(14, 14 * kk())
      const wd = Math.max(...nm.split(' ').map((y) => tw(y, 1)))
      while (fs > 11 * kk() && wd * fs > sz * 0.88) fs -= 0.5
      const lc = Math.min(2, nLines(nm, sz * 0.88, fs))
      out.push(T(x, y + ch + 4, sz, lc * fs * 1.2, nm, { fs, fw: 700, lc, lh: 1.2, ai: 'flex-start' }))
    })
    return out
  }
  const G = gridFit(W, H, n, m40, m40 * A, p, g, A)
  const pg = paged(d.items, G.per, d.page)
  pg.items.forEach(({ it, i }, k) => {
    const x = G.x0 + (k % G.cols) * (G.iw + g)
    const y = G.y0 + Math.floor(k / G.cols) * (G.ih + g)
    out.push(...cover(x, y, G.iw, G.ih, it, Math.min(10, G.iw * 0.16), `tap:${i}`, i === d.playing))
  })
  return [...out, ...pageMark(W, H, G, p, pg.cur)]
}

export const PLAYLISTS: Kind<CoversData> = {
  name: 'Spotify Playlists',
  grow: 'stretch',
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
  layouts: each('even', COLL, (W, H, d, c) => covers(W, H, d, c.s)),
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
