// Shared builders of the tile-sizing layouts (canon `tile-sizing.js`): the fat fader, page dots, round buttons,
// sparkline, gauge arc, progress bar, collection grid, avatar, cover and art placeholders. All in design units.
import { I, type Paint, R, T, type TileNode } from './nodes'

/** A placeholder gradient from a hue (art without an image). */
export const GR = (h: number) => `linear-gradient(145deg, hsl(${h} 55% 62%), hsl(${(h + 40) % 360} 45% 32%))`
/** Text on placeholder art. */
export const ON_ART = '#f8f8fa'

export interface FaderOpts {
  /** 'h' runs left → right; default vertical (bottom → top). */
  dir?: 'h' | 'v'
  gap?: number
  /** Handle thickness. */
  hd?: number
  /** Handle length across the fader. */
  hw?: number
  /** Track radius. */
  r: number
  muted?: boolean
  /** Touch zone id: the fader's box becomes `fader:<hit>`. */
  hit: string
}

/** The fat fader (Discord mixer sheet): two halves with a gap around a thin handle. `split` = the handle's centre. */
export function fader(x: number, y: number, w: number, h: number, v: number, o: FaderOpts) {
  const V = o.dir !== 'h'
  const gp = o.gap ?? 4
  const hd = o.hd ?? 4
  const m = !!o.muted
  const R0 = Math.max(4, o.r)
  const r1 = Math.min(6, R0)
  const fill = m ? 'var(--s3)' : 'var(--primary)'
  const tr = m ? 'var(--s2)' : 'var(--pc)'
  const hc = m ? 'var(--on-var)' : 'var(--primary)'
  const out: TileNode[] = []
  let split: number
  if (V) {
    const yh = y + h * (1 - v)
    const a = yh - gp - hd / 2 - y
    const b = y + h - (yh + gp + hd / 2)
    const hw = o.hw ?? w + 8
    if (a > 1) out.push(R(x, y, w, a, tr, [R0, R0, r1, r1]))
    if (b > 1) out.push(R(x, yh + gp + hd / 2, w, b, fill, [r1, r1, R0, R0]))
    out.push(R(x + (w - hw) / 2, yh - hd / 2, hw, hd, hc, hd / 2))
    split = yh
  } else {
    const xh = x + w * v
    const a = xh - gp - hd / 2 - x
    const b = x + w - (xh + gp + hd / 2)
    const hh = o.hw ?? h + 8
    if (a > 1) out.push(R(x, y, a, h, fill, [R0, r1, r1, R0]))
    if (b > 1) out.push(R(xh + gp + hd / 2, y, b, h, tr, [r1, R0, R0, r1]))
    out.push(R(xh - hd / 2, y + (h - hh) / 2, hd, hh, hc, hd / 2))
    split = xh
  }
  out.push(R(x, y, w, h, 'transparent', 0, { hit: `fader:${o.hit}` }))
  return { nodes: out, split }
}

export interface Channel {
  name: string
  g: string
  v: number
  val: string
  muted?: boolean
  title?: string
}
export interface FaderLabOpts extends FaderOpts {
  /** Icon size. */
  iz?: number
  /** Value font size. */
  vfs?: number
  /** false hides the value (horizontal faders). */
  val?: boolean
  /** The icon is a button (canon: tap = mute): its zone id, on top of the fader's. */
  mute?: string
}

/** A fader with its icon at the start and value at the end, inside it; both flip colour with the side they're on. */
export function faderLab(x: number, y: number, w: number, h: number, v: number, d: Channel, o: FaderLabOpts) {
  const V = o.dir !== 'h'
  const m = !!d.muted
  const iz = o.iz ?? 20
  const f = fader(x, y, w, h, v, { ...o, muted: m })
  const sp = f.split
  const onFill = 'var(--on-primary)'
  const onTr = 'var(--on-pc)'
  const q = m ? 'var(--on-var)' : null
  const out: TileNode[] = [...f.nodes]
  if (V) {
    const ic = y + 8 + iz / 2
    const vc = y + h - 16
    out.push(I(x + (w - iz) / 2, y + 8, iz, m ? 'volume_off' : d.g, q ?? (ic < sp ? onTr : onFill)))
    out.push(
      T(x, y + h - 26, w, 20, m ? '' : d.val, {
        mono: true,
        fs: o.vfs ?? 14,
        fw: 700,
        ta: 'center',
        c: q ?? (vc > sp ? onFill : onTr),
      }),
    )
  } else {
    out.push(I(x + 10, y + (h - iz) / 2, iz, m ? 'volume_off' : d.g, q ?? (x + 10 + iz / 2 < sp ? onFill : onTr)))
    if (o.val !== false)
      out.push(
        T(x + w - 58, y, 48, h, m ? 'Muted' : d.val, {
          mono: !m,
          fs: o.vfs ?? 14,
          fw: 700,
          ta: 'right',
          c: q ?? (x + w - 20 < sp ? onFill : onTr),
        }),
      )
  }
  // A thumb-sized zone around the icon (kept inside the fader), above the fader's own.
  if (o.mute) {
    const z = Math.min(40, V ? w : h)
    const cx = V ? x + w / 2 : x + 10 + iz / 2
    const cy = V ? y + 8 + iz / 2 : y + h / 2
    const zx = Math.max(x, Math.min(x + w - z, cx - z / 2))
    const zy = Math.max(y, Math.min(y + h - z, cy - z / 2))
    out.push(R(zx, zy, z, z, 'transparent', 0, { hit: `tap:${o.mute}` }))
  }
  return out
}

/** Page dots centred in `W` at `y`; the current one is a pill. No more than fit the width. */
export function dots(W: number, y: number, pages: number, i: number): TileNode[] {
  const n = Math.min(pages, Math.max(1, Math.floor((W - 8 + 5) / 11)))
  const out: TileNode[] = []
  let x = (W - (n * 6 + (n - 1) * 5 + 8)) / 2
  for (let k = 0; k < n; k++) {
    const a = k === i ? 14 : 6
    out.push(R(x, y, a, 6, k === i ? 'var(--primary)' : 'var(--track)', 3))
    x += a + 5
  }
  return out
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
  /** Room kept for page dots. */
  dh: number
}
/** A collection grid: as many items of at least minW×minH as fit, stretched evenly to fill; pages when they don't. */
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
  let cols = Math.max(1, Math.floor((W - 2 * p + g) / (minW + g)))
  let rows = Math.max(1, Math.floor((H - 2 * p + g) / (minH + g)))
  let dh = 0
  if (cols * rows < n) {
    dh = 14
    rows = Math.max(1, Math.floor((H - 2 * p - dh + g) / (minH + g)))
  } else {
    cols = Math.min(cols, n)
    rows = Math.ceil(n / cols)
  }
  let iw = (W - 2 * p - (cols - 1) * g) / cols
  let ih = (H - 2 * p - dh - (rows - 1) * g) / rows
  if (aspect) {
    const s = Math.min(iw, ih / aspect)
    iw = s
    ih = s * aspect
  }
  const gw = cols * iw + (cols - 1) * g
  const gh = rows * ih + (rows - 1) * g
  return {
    cols,
    rows,
    iw,
    ih,
    x0: (W - gw) / 2,
    y0: p + (H - 2 * p - dh - gh) / 2,
    per: cols * rows,
    pages: Math.ceil(n / (cols * rows)),
    dh,
  }
}

/** A member: initials, hue, speaking, muted. */
export type Member = [string, number, boolean?, boolean?]
export function avatar(x: number, y: number, s: number, [ini, hue, sp, mu]: Member): TileNode[] {
  return [
    R(x, y, s, s, GR(hue), s / 2, {
      sh: sp ? `0 0 0 ${Math.max(2, s * 0.05)}px var(--s1), 0 0 0 ${Math.max(4, s * 0.1)}px var(--ok)` : undefined,
      op: mu ? 0.55 : 1,
    }),
    T(x, y, s, s, ini, { fs: Math.round(s * 0.4), fw: 800, ta: 'center', c: ON_ART }),
    ...(mu
      ? [
          R(x + s * 0.68, y + s * 0.68, s * 0.34, s * 0.34, 'var(--crit)', s * 0.17),
          I(x + s * 0.72, y + s * 0.72, s * 0.26, 'mic_off', 'var(--on-status)'),
        ]
      : []),
  ]
}

/** Album art, or the palette placeholder with a music glyph — never an empty half. */
export const art = (x: number, y: number, s: number, has: boolean, r: number): TileNode[] =>
  has
    ? [R(x, y, s, s, GR(300), r)]
    : [
        R(x, y, s, s, 'linear-gradient(145deg, var(--pc), var(--tc))', r),
        I(x + s * 0.32, y + s * 0.32, s * 0.36, 'music_note', 'var(--on-pc)'),
      ]
