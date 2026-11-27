// Now playing and lyrics (canon «Tile sizing» §04, `tile-sizing.js` round 11): no cover → a palette placeholder, never
// an empty half; text laid out top-down, controls bottom-up, text with no room drops. Zones: `tap:play`, `tap:prev`,
// `tap:next`.
import { type Kind, L } from './kind'
import { EF, fits, fitT, I, kk, nLines, R, T, type TileNode, TZ } from './nodes'
import { art, btn, pbar } from './parts'

export interface NowPlayingData {
  title: string
  artist: string
  /** Position 0–1. */
  pos: number
  cover: boolean
  playing?: boolean
}
const playG = (d: NowPlayingData) => (d.playing ? 'pause' : 'play_arrow')
const play = (x: number, y: number, z: number, d: NowPlayingData, iz?: number) =>
  btn(x, y, z, playG(d), { bg: 'var(--primary)', c: 'var(--on-primary)', r: 14, iz, hit: 'play' })
const next = (x: number, y: number, z: number, bg?: string) => btn(x, y, z, 'skip_next', { bg, hit: 'next' })

/** Previous · play · next across `w`. */
function ctrls(x: number, y: number, w: number, z: number, d: NowPlayingData): TileNode[] {
  const zp = z + 4
  return [
    ...btn(x, y, z, 'skip_previous', { bg: 'transparent', hit: 'prev' }),
    ...play(x + (w - zp) / 2, y - 2, zp, d, 24),
    ...next(x + w - z, y, z, 'transparent'),
  ]
}
/** Title (up to two lines), then the artist while there's room. */
function npText(x: number, y: number, w: number, hMax: number, d: NowPlayingData, fsT = 16) {
  const out: TileNode[] = []
  const t1 = fitT(d.title, w, Math.min(hMax, 2 * EF(fsT) * 1.15), fsT, 2)
  if (!t1) return { out, h: 0 }
  let h = t1.lc * EF(t1.fs) * 1.15
  out.push(T(x, y, w, h, d.title, { fs: t1.fs, fw: 800, lc: t1.lc }))
  if (h + 20 <= hMax && fits(d.artist, w, 18, 14)) {
    out.push(T(x, y + h + 2, w, 18, d.artist, { c: 'var(--on-var)' }))
    h += 20
  }
  return { out, h }
}
const mid = (ns: TileNode[], dy: number) => ns.map((n) => ({ ...n, y: n.y + dy }))
const artist = (x: number, y: number, w: number, d: NowPlayingData) => T(x, y, w, 18, d.artist, { c: 'var(--on-var)' })

export const NOW_PLAYING: Kind<NowPlayingData> = {
  name: 'Now playing',
  d: { title: 'Track 1', artist: 'The Testers', pos: 0.38, cover: false, playing: true },
  layouts: [
    // The whole tile is play / pause: without a cover the placeholder carries the state, with one a small badge.
    L('cover', 'square', 52, 52, (W, H, d, c) => [
      ...(d.cover
        ? [
            ...art(5, 5, W - 10, H - 10, true, c.R - 5),
            R(W - 29, H - 29, 22, 22, 'rgba(20,20,20,0.6)', 11),
            I(W - 26, H - 26, 16, playG(d), '#fafafa'),
          ]
        : [
            R(5, 5, W - 10, H - 10, 'linear-gradient(145deg, var(--pc), var(--tc))', c.R - 5),
            I((W - 24) / 2, (H - 24) / 2, 24, playG(d), 'var(--on-pc)'),
          ]),
      R(0, 0, W, H, 'transparent', 0, { hit: 'tap:play' }),
    ]),
    L('col', 'tall', 52, 114, (W, H, d, c) => {
      const z = TZ()
      const a = Math.min(W - 10, H - z - 16)
      return [...art((W - a) / 2, 5, a, a, d.cover, Math.min(12, c.R - 5)), ...play((W - z) / 2, H - 5 - z, z, d)]
    }),
    L('col', 'column', 52, 176, (W, H, d, c) => {
      const z = TZ()
      const a = Math.min(W - 10, H - 2 * z - 22)
      return [
        ...art((W - a) / 2, 5, a, a, d.cover, Math.min(12, c.R - 5)),
        ...play((W - z) / 2, H - 5 - 2 * z - 6, z, d),
        ...next((W - z) / 2, H - 5 - z, z),
      ]
    }),
    L('row', 'wide', 114, 52, (W, H, d, c) => {
      const z = TZ()
      const a = H - 12
      const x1 = 6 + a + 8
      const w1 = W - x1 - 8 - z - 6
      const t1 = fitT(d.title, w1, H - 8, 14, 2)
      return [
        ...art(6, 6, a, a, d.cover, Math.min(10, c.R - 6)),
        ...(t1 ? [T(x1, 4, w1, H - 8, d.title, { fs: t1.fs, fw: 700, lc: t1.lc })] : []),
        ...play(W - 6 - z, (H - z) / 2, z, d),
      ]
    }),
    L('strip', 'strip', 176, 52, (W, H, d, c) => {
      const z = TZ()
      const a = H - 12
      const x1 = 6 + a + 8
      const tx = npText(x1, 0, W - x1 - 8 - z - 6, H - 8, d, 14)
      return [
        ...art(6, 6, a, a, d.cover, Math.min(10, c.R - 6)),
        ...mid(tx.out, (H - tx.h) / 2),
        ...play(W - 6 - z, (H - z) / 2, z, d),
      ]
    }),
    L('strip-l', 'strip', 238, 52, (W, H, d, c) => {
      const z = TZ()
      const a = H - 12
      const x1 = 6 + a + 8
      const tx = npText(x1, 0, W - x1 - 8 - 2 * z - 10, H - 8, d, 14)
      return [
        ...art(6, 6, a, a, d.cover, Math.min(10, c.R - 6)),
        ...mid(tx.out, (H - tx.h) / 2),
        ...play(W - 12 - 2 * z, (H - z) / 2, z, d),
        ...next(W - 6 - z, (H - z) / 2, z),
      ]
    }),
    L('wide', 'wide', 176, 114, (W, H, d, c) => {
      const p = 8
      const z = TZ()
      const cy = H - 4 - z
      const py = cy - 10
      const top = py - 6 - p
      const a = Math.min(top, 64)
      const x1 = p + a + 10
      const tx = npText(x1, p, W - p - x1, top, d)
      return [
        ...art(p, p, a, a, d.cover, Math.min(12, c.R - p)),
        ...tx.out,
        ...pbar(p, py, W - 2 * p, 4, d.pos),
        ...ctrls(p, cy, W - 2 * p, z, d),
      ]
    }),
    L('sq', 'square', 114, 114, (W, H, d) => {
      const p = 6
      const z = TZ()
      const cy = H - 4 - z
      const py = cy - 9
      const a = Math.min(34, py - 8 - p)
      const x1 = p + a + 8
      const t1 = fitT(d.title, W - p - x1, a, 14, 2)
      const out = art(p, p, a, a, d.cover, 8)
      // (A square box keeps the design height, so the canon's artist line here never had room.)
      if (t1) out.push(T(x1, p, W - p - x1, a, d.title, { fs: t1.fs, fw: 800, lc: t1.lc }))
      return [...out, ...pbar(p, py, W - 2 * p, 4, d.pos), ...ctrls(p, cy, W - 2 * p, z, d)]
    }),
    L('sq-l', 'square', 176, 176, (W, H, d) => {
      const p = 10
      const z = TZ()
      const cy = H - 6 - z
      const py = cy - 12
      const a = Math.min(76, py - 30 - p)
      const x1 = p + a + 10
      const tx = npText(x1, p, W - p - x1, a, d)
      const out = [...art(p, p, a, a, d.cover, 12), ...tx.out]
      if (tx.h < 34 && p + a + 26 <= py - 4 && fits(d.artist, W - 2 * p, 18, 14))
        out.push(artist(p, p + a + 6, W - 2 * p, d))
      return [...out, ...pbar(p, py, W - 2 * p, 4, d.pos), ...ctrls(p, cy, W - 2 * p, z, d)]
    }),
    L('tall', 'tall', 114, 176, (W, H, d, c) => {
      const p = 8
      const z = TZ()
      const cy = H - 4 - z
      const py = cy - 10
      const t1 = fitT(d.title, W - 2 * p, 2 * 16 * 1.15 * kk(), 16, 2)
      const th = t1 ? t1.lc * EF(t1.fs) * 1.15 : 0
      const ah = fits(d.artist, W - 2 * p, 18, 14) ? 20 : 0
      const a = Math.max(0, Math.min(W - 2 * p, py - 8 - ah - th - 8 - p))
      const ty = p + a + 8
      const out = art((W - a) / 2, p, a, a, d.cover, Math.min(c.R - p, 18))
      if (t1) out.push(T(p, ty, W - 2 * p, th, d.title, { fs: t1.fs, fw: 800, lc: t1.lc }))
      if (ah) out.push(artist(p, ty + th + 2, W - 2 * p, d))
      return [...out, ...pbar(p, py, W - 2 * p, 4, d.pos), ...ctrls(p, cy, W - 2 * p, z, d)]
    }),
  ],
}

export interface LyricsData {
  lines: string[]
  /** The line being sung. */
  at: number
  /** Tile settings: text size (0.85 small · 1 · 1.2 large), centred lines, how many lines each side of the sung one
   * stay bright (default 1; the rest dim). */
  size?: number
  ta?: 'left' | 'center'
  near?: number
}
/**
 * `n` lines around the sung one, boxed at 1.2 line height, 6 apart; lines are counted at 90 % of the width (the
 * estimate runs narrow on real glyphs). The sung line (weight 800, counted at 80 %) is 18 → 14 until it fits 3 lines,
 * below 14 only when even that is taller than the tile. When the stack is taller than the tile, the farthest leave.
 */
function lyr(W: number, H: number, d: LyricsData, n: number): TileNode[] {
  const sung = d.lines[d.at]
  if (sung === undefined) return []
  const p = 12
  const w = W - 2 * p
  const mid = Math.floor(n / 2)
  const G = 6
  const wc = w * 0.8
  const k0 = d.size ?? 1
  const base = Math.round(14 * k0)
  let cfs = base
  let cl = nLines(sung, wc, EF(base))
  for (let fs = Math.round(18 * k0); fs >= base; fs--) {
    const k = nLines(sung, wc, EF(fs))
    if (k <= 3) {
      cfs = fs
      cl = k
      break
    }
  }
  while (cfs > 11 && cl * EF(cfs) * 1.2 > H - 2 * p) {
    cfs--
    cl = nLines(sung, wc, EF(cfs))
  }
  const rows: { txt: string; fs: number; lc: number; h: number; cur: boolean; dist: number }[] = []
  for (let k = 0; k < n; k++) {
    const j = d.at + k - mid
    const txt = d.lines[j]
    if (txt === undefined) continue
    const cur = k === mid
    const fs = cur ? cfs : base
    const lc = cur ? cl : nLines(txt, w * 0.9, EF(base))
    if (!cur && lc > 3) continue
    rows.push({ txt, fs, lc, h: lc * EF(fs) * 1.2, cur, dist: Math.abs(k - mid) })
  }
  const tot = () => rows.reduce((s, r) => s + r.h, 0) + (rows.length - 1) * G
  // With more than one row there is always a non-sung one to drop (only one is sung).
  while (rows.length > 1 && tot() > H - 2 * p + 0.5) {
    let i = 0
    let dm = 0
    rows.forEach((r, k) => {
      if (!r.cur && r.dist >= dm) {
        dm = r.dist
        i = k
      }
    })
    rows.splice(i, 1)
  }
  let y = p + Math.max(0, (H - 2 * p - tot()) / 2)
  return rows.map((r) => {
    const node = T(p, y, w, r.h, r.txt, {
      fs: r.fs,
      fw: r.cur ? 800 : 600,
      c: r.cur ? 'var(--on)' : 'var(--on-var)',
      lc: r.lc,
      lh: 1.2,
      ta: d.ta ?? 'left',
      op: r.dist > (d.near ?? 1) ? 0.55 : 1,
    })
    y += r.h + G
    return node
  })
}

export const LYRICS: Kind<LyricsData> = {
  name: 'Spotify Lyrics',
  d: {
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
  layouts: [
    L('square', 'square', 114, 114, (W, H, d) => lyr(W, H, d, 3)),
    L('square-l', 'square', 163, 163, (W, H, d) => lyr(W, H, d, 3)),
    L('wide', 'wide', 238, 114, (W, H, d) => lyr(W, H, d, 3)),
    L('tall', 'tall', 163, 341, (W, H, d) => lyr(W, H, d, 6)),
  ],
}
