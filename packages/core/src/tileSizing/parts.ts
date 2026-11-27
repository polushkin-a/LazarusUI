// Shared builders of the tile-sizing layouts (canon `tile-sizing.js` round 11): page dots / counter, round buttons,
// sparkline, gauge arc, progress bar, collection grid, avatar, cover and art placeholders. All in design units.
import { I, type Paint, R, T, type TileNode } from './nodes'

/** A placeholder gradient from a hue (art without an image). */
export const GR = (h: number) => `linear-gradient(145deg, hsl(${h} 55% 62%), hsl(${(h + 40) % 360} 45% 32%))`
/** Text on placeholder art. */
export const ON_ART = '#f8f8fa'

/** The pager band's height. */
export const PH = 14
/** Page dots centred in the band (the current one a pill) when they fit, else an "i/n" counter; the band turns the
 * page (`tap:page`). Callers draw it only for two pages or more. */
export function pager(x: number, y: number, w: number, n: number, i = 0): TileNode[] {
  const zone = R(x, y - 6, w, PH + 12, 'transparent', 0, { hit: 'tap:page' })
  const dw = n * 6 + (n - 1) * 5 + 8
  if (dw > w) return [T(x, y, w, PH, `${i + 1}/${n}`, { mono: true, fw: 700, ta: 'center', c: 'var(--on-var)' }), zone]
  const out: TileNode[] = []
  let px = x + (w - dw) / 2
  for (let k = 0; k < n; k++) {
    const a = k === i ? 14 : 6
    out.push(R(px, y + 4, a, 6, k === i ? 'var(--primary)' : 'var(--track)', 3))
    px += a + 5
  }
  return [...out, zone]
}
/** 4-px dots 3 apart down an edge (the caller checked they fit `h`). */
export function pagerV(x: number, y: number, h: number, n: number, i = 0): TileNode[] {
  const dh = n * 4 + (n - 1) * 3
  const out: TileNode[] = []
  let py = y + (h - dh) / 2
  for (let k = 0; k < n; k++) {
    out.push(R(x, py, 4, 4, k === i ? 'var(--primary)' : 'var(--track)', 2))
    py += 7
  }
  return [...out, R(x - 8, y, 20, h, 'transparent', 0, { hit: 'tap:page' })]
}
/** The page a list shows: `per` items from page `page` (wrapping), each with its index in the whole list. */
export function paged<T>(all: T[], per: number, page = 0) {
  const pages = Math.max(1, Math.ceil(all.length / per))
  const cur = ((page % pages) + pages) % pages
  return { pages, cur, items: all.slice(cur * per, cur * per + per).map((it, k) => ({ it, i: cur * per + k })) }
}

/** A round (or `r`-cornered) icon button. */
export function btn(
  x: number,
  y: number,
  z: number,
  g: string,
  o: { bg?: Paint; c?: Paint; r?: number; iz?: number; hit: string },
): TileNode[] {
  const iz = o.iz ?? 22
  return [
    R(x, y, z, z, o.bg ?? 'var(--s2)', o.r ?? z / 2, { hit: `tap:${o.hit}` }),
    I(x + (z - iz) / 2, y + (z - iz) / 2, iz, g, o.c ?? 'var(--on)'),
  ]
}

/** A sparkline through `vals` (0–1) in the box. */
export const spark = (x: number, y: number, w: number, h: number, vals: number[]) =>
  vals
    .map((v, i) => `${i ? 'L' : 'M'}${(x + (i / (vals.length - 1)) * w).toFixed(1)} ${(y + h - v * h).toFixed(1)}`)
    .join(' ')

/** A 270° gauge arc from the lower left, filled to `f` (0–1). */
export function arc(cx: number, cy: number, r: number, f: number) {
  const a0 = 135
  const a1 = 135 + 270 * Math.max(0.001, f)
  const p = (a: number) => [cx + r * Math.cos((a * Math.PI) / 180), cy + r * Math.sin((a * Math.PI) / 180)]
  const [x0, y0] = p(a0)
  const [x1, y1] = p(a1)
  return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`
}

/** A progress bar filled to `f` in `c`; `mark` (0–1) adds a tick there (a bar's 90 % detent). */
export const pbar = (
  x: number,
  y: number,
  w: number,
  h: number,
  f: number,
  mark?: number,
  c: Paint = 'var(--primary)',
): TileNode[] => [
  R(x, y, w, h, 'var(--track)', h / 2),
  R(x, y, w * Math.max(0, Math.min(1, f)), h, c, h / 2),
  ...(mark !== undefined ? [R(x + w * mark - 1, y - 4, 2, h + 8, 'var(--on-var)', 1)] : []),
]

export interface GridFit {
  cols: number
  rows: number
  iw: number
  ih: number
  x0: number
  y0: number
  per: number
  pages: number
  /** Room kept for the pager band under the grid, or a counter column at the side. */
  dh: number
  side: number
}
/** A collection grid: as many items of at least minW×minH as fit, stretched evenly; pages (a band under it, else a
 * counter at the side) when they don't. */
export function gridFit(
  W: number,
  H: number,
  n: number,
  minW: number,
  minH: number,
  p: number,
  g: number,
  aspect?: number,
): GridFit {
  const fitC = (w: number, h: number) => [
    Math.max(1, Math.floor((w - 2 * p + g) / (minW + g))),
    Math.max(1, Math.floor((h - 2 * p + g) / (minH + g))),
  ]
  let [cols, rows] = fitC(W, H)
  let dh = 0
  let side = 0
  if (cols * rows < n) {
    if (H - 2 * p - rows * (minH + g) + g >= PH + 2 || H - 2 * p - PH - 2 >= minH) {
      dh = PH + 2
      ;[cols, rows] = fitC(W, H - dh)
    } else if (W - 2 * p - 36 >= minW) {
      side = 36
      ;[cols, rows] = fitC(W - side, H)
    }
  } else {
    cols = Math.min(cols, n)
    rows = Math.ceil(n / cols)
  }
  let iw = (W - 2 * p - side - (cols - 1) * g) / cols
  let ih = (H - 2 * p - dh - (rows - 1) * g) / rows
  if (aspect) {
    const s = Math.min(iw, ih / aspect)
    iw = s
    ih = s * aspect
  }
  const gw = cols * iw + (cols - 1) * g
  const gh = rows * ih + (rows - 1) * g
  const per = cols * rows
  return {
    cols,
    rows,
    iw,
    ih,
    x0: p + (W - 2 * p - side - gw) / 2,
    y0: p + (H - 2 * p - dh - gh) / 2,
    per,
    pages: Math.ceil(n / per),
    dh,
    side,
  }
}
/** A grid's page mark: the band of dots, or the counter column. */
export function pageMark(W: number, H: number, G: GridFit, p: number, page = 0): TileNode[] {
  if (G.pages <= 1) return []
  if (G.side)
    return [
      T(W - p - G.side, 0, G.side, H, `${page + 1}/${G.pages}`, {
        mono: true,
        fw: 700,
        ta: 'center',
        c: 'var(--on-var)',
      }),
      R(W - p - G.side, 0, G.side, H, 'transparent', 0, { hit: 'tap:page' }),
    ]
  return G.dh ? pager(p, H - p - PH, W - 2 * p, G.pages, page) : []
}

/** A member: initials, hue, speaking, muted, and their picture when there is one. */
export type Member = [string, number, boolean?, boolean?, string?]
export function avatar(x: number, y: number, s: number, [ini, hue, sp, mu, img]: Member): TileNode[] {
  return [
    R(x, y, s, s, GR(hue), s / 2, {
      sh: sp ? `0 0 0 ${Math.max(2, s * 0.05)}px var(--s1), 0 0 0 ${Math.max(4, s * 0.1)}px var(--ok)` : undefined,
      op: mu ? 0.55 : 1,
      img,
    }),
    ...(img
      ? []
      : [
          T(x + s * 0.2, y + s * 0.2, s * 0.52, s * 0.52, ini, {
            fs: Math.round(s * 0.4),
            fw: 800,
            ta: 'center',
            c: ON_ART,
          }),
        ]),
    ...(mu
      ? [
          R(x + s * 0.72, y + s * 0.72, s * 0.32, s * 0.32, 'var(--crit)', s * 0.17),
          I(x + s * 0.76, y + s * 0.76, s * 0.24, 'mic_off', 'var(--on-status)'),
        ]
      : []),
  ]
}
/** The online dot on an avatar's corner. */
export const statusDot = (x: number, y: number, a: number) =>
  R(x + a * 0.72, y + a * 0.72, a * 0.26, a * 0.26, 'var(--ok)', a * 0.13, { sh: '0 0 0 3px var(--s1)' })

/** Album art, or the palette placeholder with a music glyph — never an empty half. */
export function art(x: number, y: number, w: number, h: number, has: boolean, r: number): TileNode[] {
  if (has) return [R(x, y, w, h, GR(300), r)]
  const g = Math.min(w, h) * 0.4
  return [
    R(x, y, w, h, 'linear-gradient(145deg, var(--pc), var(--tc))', r),
    I(x + (w - g) / 2, y + (h - g) / 2, g, 'music_note', 'var(--on-pc)'),
  ]
}
