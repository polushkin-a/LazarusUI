// Covers in real px (canon rounds 13–16). Spotify Playlists as the old wall (`plO`): one cover per cell, 2×2 cells a
// cover from 4×4, the name inside a cover from 90 and under it from 120, three columns filling 4×6 and up, the
// round-16 mosaic (`mosaic`). The Steam Library (`libB`): the capsule's 2:3, never cropped; the largest capsule that
// shows every game, pages under 40 wide. Art without a picture keeps the app's gradient (the renderer draws linear
// gradients only), with the canon's glyph per kind of playlist.
import type { CoverMark, CoversData, Playlist } from './collections'
import type { Ctx } from './kind'
import { I, nLines, R, T, type TileNode } from './nodes'
import { GR, PH, paged, pager, pbar } from './parts'

const WHITE = 'hsl(0 0% 98%)'
/** The canon's glyph per kind of playlist. */
const plGlyph = (t: string) =>
  /Radio/.test(t)
    ? 'radio'
    : /^This Is/.test(t)
      ? 'person'
      : /Discover/.test(t)
        ? 'explore'
        : /Release Radar/.test(t)
          ? 'new_releases'
          : /Mix/.test(t)
            ? 'auto_awesome'
            : 'queue_music'

/** A Steam mark on a cover: running (a green dot), downloading (a bar), not installed (dimmed, a download chip). */
function marks(x: number, y: number, w: number, h: number, mk: CoverMark, r: number, on: boolean): TileNode[] {
  const out: TileNode[] = []
  if (on && w >= 40)
    out.push(
      R(x + 5, y + 5, 16, 16, 'var(--ok)', 8, { sh: '0 0 0 2px var(--s1)' }),
      R(x + 10, y + 10, 6, 6, 'var(--on-status)', 3),
    )
  if (mk.pct !== undefined) out.push(...pbar(x + 5, y + h - 10, w - 10, 5, mk.pct))
  if (mk.dim) {
    out.push(R(x, y, w, h, 'var(--s1)', r, { op: 0.55 }))
    if (w >= 44)
      out.push(R(x + w - 27, y + 5, 22, 22, 'var(--s1)', 11), I(x + w - 23, y + 9, 14, 'download', 'var(--on)'))
  }
  return out
}
/** The playing one: an equaliser chip in its corner. */
const eq = (x: number, y: number, cc: number): TileNode[] => [
  R(x + cc - 36, y + 6, 30, 22, 'var(--s1)', 11),
  ...[0, 3, 1].map((dy, k) => R(x + cc - 28 + k * 5, y + 12 + dy, 3, 10 - dy, 'var(--primary)', 1.5)),
]

/** A Spotify cover `cc` square: the picture, Liked (a heart on --primary), DJ, or the gradient and its glyph. */
function cov(
  x: number,
  y: number,
  cc: number,
  it: Playlist,
  i: number,
  d: CoversData,
  o: { lab: boolean; r: number; one?: boolean; old: boolean },
) {
  const [nm, hue, img, mk = {}] = it
  const hit = `tap:${i}`
  const ct = cc >= 90 && !o.lab
  const cin = Math.max(7, Math.round(cc * 0.08))
  const out: TileNode[] = []
  if (img) out.push(R(x, y, cc, cc, 'var(--s2)', o.r, { hit, img }))
  else if (mk.sp === 'liked' || nm === 'Liked Songs') {
    const hz = o.one ? cc * 0.36 : cc * 0.44
    const hy = o.one ? y + Math.max(4, (cc - 30 - hz) / 2) : y + (cc - hz) / 2
    out.push(
      R(x, y, cc, cc, 'var(--primary)', o.r, { hit }),
      I(x + (cc - hz) / 2, hy, hz, 'favorite', 'var(--on-primary)'),
    )
  } else if (mk.sp === 'dj' || nm === 'DJ')
    out.push(
      R(x, y, cc, cc, 'var(--tc)', o.r, { hit }),
      T(x, y, cc, cc, 'DJ', {
        mono: true,
        fs: Math.round(cc * 0.38),
        fw: 800,
        ta: 'center',
        c: 'var(--tertiary)',
        ls: -0.08,
        fit: false,
        deco: true,
      }),
    )
  else {
    out.push(
      R(x, y, cc, cc, GR(hue), o.r, { hit }),
      I(x + cin, y + cin, Math.round(cc * (ct ? 0.2 : 0.38)), o.old ? plGlyph(nm) : 'queue_music', WHITE),
    )
    if (ct) {
      const f = Math.max(11, Math.round(cc * 0.12))
      const lc = Math.min(3, nLines(nm, cc - 2 * cin, f))
      out.push(
        T(x + cin, y + cc - cin - lc * f * 1.12, cc - 2 * cin, lc * f * 1.12, nm, {
          fs: f,
          fw: 800,
          lc,
          lh: 1.1,
          c: WHITE,
          ls: -0.035,
        }),
      )
    }
  }
  if (i === d.playing && cc >= 60) out.push(...eq(x, y, cc))
  out.push(...marks(x, y, cc, cc, mk, o.r, !!mk.g))
  if (o.lab) out.push(T(x, y + cc + 8, cc, 13 * 1.25, nm, { fs: 13, fw: 600 }))
  return out
}

/** The page counter / dots with their zone. */
const count = (x: number, y: number, w: number, h: number, cur: number, pages: number, fs = 12): TileNode[] => [
  T(x, y, w, h, `${cur + 1}/${pages}`, { mono: true, fs, fw: 700, ta: 'center', c: 'var(--on-var)' }),
  R(x, y, w, h, 'transparent', 0, { hit: 'tap:page' }),
]

export function playlistsB(W: number, H: number, d: CoversData, c: Ctx): TileNode[] {
  if ((d.aspect ?? 1) > 1.2) return libB(W, H, d, c)
  const n = d.items.length
  const old = c.rt === 'oldc' || c.rt === 'fill'
  if (c.fw === 1 && c.fh === 1) {
    // One cover, the rest a page away.
    const pg = paged(d.items, 1, d.page)
    const { it, i } = pg.items[0]
    const out = cov(0, 0, Math.min(W, H), it, i, d, { lab: false, r: c.R, one: n > 1, old })
    return n > 1
      ? [...out, R(W - 40, H - 28, 34, 22, 'var(--s1)', 11), ...count(W - 40, H - 28, 34, 22, pg.cur, n, 11)]
      : out
  }
  if (d.mosaic && Math.min(c.fw, c.fh) >= 2) return mosaic(W, H, d, old)
  const fill = c.rt === 'fill'
  const big = c.fw >= 4 && c.fh >= 4
  const s2 = big ? 2 : 1
  const p = 10
  const gap = big ? 12 : 8
  const cols = fill ? 3 : Math.max(1, Math.floor(c.fw / s2))
  const ccW = fill ? Math.floor((W - 2 * p - (cols - 1) * gap) / cols) : 0
  const rows = fill
    ? Math.max(1, Math.floor((H - 2 * p - 18 + gap) / (ccW + (ccW >= 120 ? 28 : 0) + gap)))
    : Math.max(1, Math.floor(c.fh / s2))
  const pg = paged(d.items, cols * rows, d.page)
  const thin = Math.min(c.fw, c.fh) === 1
  const vthin = thin && c.fw === 1
  const many = pg.pages > 1
  const dotsH = (!thin || vthin) && many ? 18 : 0
  const cntW = thin && !vthin && many ? 48 : 0
  const fit = (lh: number) =>
    Math.floor(
      Math.min((W - 2 * p - cntW - (cols - 1) * gap) / cols, (H - 2 * p - dotsH - (rows - 1) * gap) / rows - lh),
    )
  const labH = fit(0) >= 120 ? 28 : 0
  const cc = fit(labH)
  const gw = cols * cc + (cols - 1) * gap
  const gh = rows * (cc + labH) + (rows - 1) * gap
  const gx = (W - cntW - gw) / 2
  const gy = (H - gh - dotsH) / 2
  const r = cc >= 120 ? 16 : 12
  const out = pg.items.flatMap(({ it, i }, k) =>
    cov(gx + (k % cols) * (cc + gap), gy + Math.floor(k / cols) * (cc + labH + gap), cc, it, i, d, {
      lab: labH > 0,
      r,
      old,
    }),
  )
  if (!many) return out
  if (vthin) return [...out, ...count(4, gy + gh + 2, W - 8, 16, pg.cur, pg.pages)]
  if (dotsH) return [...out, ...pager(p, gy + gh + (H - gy - gh - PH) / 2, W - 2 * p, pg.pages, pg.cur)]
  return [...out, ...count(W - p - cntW, 0, cntW, H, pg.cur, pg.pages)]
}

/** A stable 0–1 from a name (FNV-1a): how big its cover wants to be in the mosaic. */
const rnd = (s: string) => {
  let h = 2166136261
  for (const ch of s) {
    h ^= ch.charCodeAt(0)
    h = Math.imul(h, 16777619) >>> 0
  }
  return (h % 1000) / 1000
}
/** The mosaic (round 16): a grid of 54–96 px units, covers 1–3 units square, the first of a page the biggest, first fit. */
function mosaic(W: number, H: number, d: CoversData, old: boolean): TileNode[] {
  const p = 10
  const g = 8
  const n = d.items.length
  const plan = (dh: number) => {
    const aw = W - 2 * p
    const ah = H - 2 * p - dh
    let best = { UC: 2, UR: 2, u: Math.floor(Math.min((aw - g) / 2, (ah - g) / 2)), sc: -1 }
    for (let UC = 2; UC <= 8; UC++)
      for (let UR = 2; UR <= 12; UR++) {
        const u = Math.floor(Math.min((aw - (UC - 1) * g) / UC, (ah - (UR - 1) * g) / UR))
        if (u < 54 || u > 96) continue
        const sc = ((UC * u + (UC - 1) * g) * (UR * u + (UR - 1) * g)) / (aw * ah) - Math.abs(u - 70) / 2000
        if (sc > best.sc) best = { UC, UR, u, sc }
      }
    return best
  }
  let dh = 0
  let { UC, UR, u } = plan(0)
  if (n > UC * UR - 3) {
    dh = PH + 4
    ;({ UC, UR, u } = plan(dh))
  }
  const sh = Math.min(UC, UR)
  const maxK = sh <= 2 ? (UR === 2 && UC >= 4 ? 2 : 1) : sh === 3 ? 2 : 3
  // Every page's placements: [row, col, units, item index].
  const pages: [number, number, number, number][][] = []
  let occ: number[][] = []
  const fresh = () => {
    occ = Array.from({ length: UR }, () => Array(UC).fill(0))
    pages.push([])
  }
  const spot = (k: number) => {
    for (let r = 0; r + k <= UR; r++)
      for (let x = 0; x + k <= UC; x++)
        if (occ.slice(r, r + k).every((row) => row.slice(x, x + k).every((v) => !v))) return [r, x] as const
    return null
  }
  fresh()
  d.items.forEach((it, i) => {
    const cnt = pages[pages.length - 1].length
    const r0 = rnd(`${it[0]}:k`)
    const want = UR <= 2 && cnt ? 1 : Math.min(cnt === 0 ? maxK : r0 < 0.16 ? 3 : r0 < 0.42 ? 2 : 1, maxK)
    let k = want
    let at = spot(k)
    while (!at && k > 1) at = spot(--k)
    if (!at) {
      fresh()
      k = want
      at = spot(k) as readonly [number, number]
    }
    for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) occ[at[0] + a][at[1] + b] = 1
    pages[pages.length - 1].push([at[0], at[1], k, i])
  })
  const many = pages.length > 1
  const cur = (((d.page ?? 0) % pages.length) + pages.length) % pages.length
  const gw = UC * u + (UC - 1) * g
  const gh = UR * u + (UR - 1) * g
  const gx = Math.round((W - gw) / 2)
  const gy = Math.round((H - gh - (many ? dh : 0)) / 2)
  const out = pages[cur].flatMap(([r, x, k, i]) => {
    const cc = k * u + (k - 1) * g
    return cov(gx + x * (u + g), gy + r * (u + g), cc, d.items[i], i, d, { lab: false, r: cc >= 120 ? 16 : 12, old })
  })
  return many ? [...out, ...pager(p, gy + gh + (H - gy - gh - PH) / 2, W - 2 * p, pages.length, cur)] : out
}

/** The Steam Library: capsules 2:3 (names under them from 88 wide), the largest that show every game, else pages. */
function libB(W: number, H: number, d: CoversData, c: Ctx): TileNode[] {
  const n = d.items.length
  const p = 10
  const g = 8
  const lab = 6 + 12 * 1.25
  const fit = (cols: number, rows: number, pg: boolean) => {
    const ah = H - 2 * p - (pg ? PH + 6 : 0)
    const free = Math.min((W - 2 * p - (cols - 1) * g) / cols, (ah - (rows - 1) * g) / rows / 1.5)
    const named = Math.min(free, ((ah - (rows - 1) * g) / rows - lab) / 1.5)
    return named >= 88 ? { cols, rows, cw: named, nm: true, pg } : { cols, rows, cw: free, nm: false, pg }
  }
  type Fit = ReturnType<typeof fit>
  let best: (Fit & { sc: number }) | null = null
  for (let cols = 1; cols <= 10; cols++)
    for (let rows = 1; rows <= 6; rows++) {
      const pg = cols * rows < n
      const f = fit(cols, rows, pg)
      if (f.cw < 40) continue
      const sc = (pg ? Math.min(n, cols * rows) * 1000 : 1e6) + f.cw
      if (!best || sc > best.sc) best = { ...f, sc }
    }
  const one = (c.fw === 1 && c.fh === 1) || (W < 100 && H < 100)
  const b: Fit = one
    ? { cols: 1, rows: 1, cw: Math.min(W - 12, (H - 12) / 1.5), nm: false, pg: n > 1 }
    : (best ?? fit(1, 1, n > 1))
  const { cols, cw, nm } = b
  const chh = cw * 1.5
  const rh = chh + (nm ? lab : 0)
  const pg = paged(d.items, one ? 1 : cols * b.rows, d.page)
  const nr = Math.ceil(pg.items.length / cols)
  const gw = cols * cw + (cols - 1) * g
  const gh = nr * rh + (nr - 1) * g
  const ah = H - 2 * p - (b.pg && !one ? PH + 6 : 0)
  const x0 = (W - gw) / 2
  const y0 = one ? (H - chh) / 2 : p + (ah - gh) / 2
  const r = Math.max(6, Math.min(12, cw * 0.1))
  const out = pg.items.flatMap(({ it, i }, k): TileNode[] => {
    const [nm0, hue, img, mk = {}] = it
    const x = x0 + (k % cols) * (cw + g)
    const y = y0 + Math.floor(k / cols) * (rh + g)
    const f = Math.max(11, Math.min(15, Math.round(cw * 0.13)))
    const up = nm0.toUpperCase()
    const lc = Math.min(3, nLines(up, cw * 0.84, f))
    return [
      R(x, y, cw, chh, img ? 'var(--s2)' : GR(hue), r, { hit: `tap:${i}`, ...(img ? { img } : {}) }),
      // No art: the name baked on the placeholder, as the capsule would.
      ...(!img && cw >= 60
        ? [
            T(x + cw * 0.08, y + chh * 0.1, cw * 0.84, lc * f * 1.12, up, {
              fs: f,
              fw: 900,
              lc,
              lh: 1.05,
              ls: 0.04,
              c: WHITE,
              ta: 'center',
            }),
          ]
        : []),
      ...marks(x, y, cw, chh, mk, r, i === d.playing || !!mk.g),
      ...(nm ? [T(x, y + chh + 6, cw, 12 * 1.25, nm0, { fs: 12, fw: 600 })] : []),
    ]
  })
  if (pg.pages < 2) return out
  return one
    ? [...out, R(W - 40, H - 28, 34, 22, 'var(--s1)', 11), ...count(W - 40, H - 28, 34, 22, pg.cur, pg.pages, 11)]
    : [...out, ...pager(p, H - p - PH, W - 2 * p, pg.pages, pg.cur)]
}

export const playlistsRoute = (fw: number, fh: number) =>
  fw === 1 && fh === 1 ? null : fw >= 4 && fh >= 6 ? 'fill' : 'oldc'
/** The Steam Library's 4×1 strip: the owner rejected it (round 15). */
export const playlistsReject = (fw: number, fh: number, d: CoversData) => (d.aspect ?? 1) > 1.2 && fw >= 4 && fh === 1
