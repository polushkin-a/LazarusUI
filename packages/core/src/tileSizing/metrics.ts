// Metric kinds (canon «Tile sizing» §02): labels never break inside a word; 1×1 takes the short label, a column a
// fixed two-line slot so the number stays put; graphs clip inside an inset plate; bars and gauges one layout a shape.
import { type Kind, L } from './kind'
import { fitFs, fitLabel, type Labelled, P, type Paint, T, type TextOpts, type TileNode, textW } from './nodes'
import { arc, pbar, spark } from './parts'

export interface MetricData extends Labelled {
  val: string
  /** Unit after the number. */
  u: string
  /** Secondary read-out: its label and value (`max` 14.2). */
  sub?: string
  sv?: string
  /** Recent values, 0–1, for the sparkline / graph. */
  hist?: number[]
  /** Fill 0–1 (bar, gauge). */
  f?: number
  /** Alert threshold line on the graph, 0–1 from the bottom (none when absent). */
  warnAt?: number
  /** The value's colour (its alert zone, an FPS under target); default --on. Also the bar / gauge fill. */
  c?: Paint
  /** A bar's tick, 0–1 along it (the 90 % detent); none when absent. */
  mark?: number
}

const SPK = [0.42, 0.5, 0.46, 0.58, 0.55, 0.63, 0.6, 0.7, 0.62, 0.68, 0.66, 0.74, 0.7, 0.78]
const FTG = [0.28, 0.3, 0.27, 0.33, 0.29, 0.31, 0.62, 0.3, 0.28, 0.34, 0.3, 0.29, 0.32, 0.3, 0.27, 0.52, 0.31, 0.29]
const fill = (d: MetricData) => d.f ?? 0
const valC = (d: MetricData) => d.c ?? 'var(--on)'
const barC = (d: MetricData) => d.c ?? 'var(--primary)'
const sub = (d: MetricData) => [d.sub, d.sv].filter(Boolean).join(' ')
/** The recent readings as a line — nothing without at least two. */
const line = (x: number, y: number, w: number, h: number, d: MetricData): TileNode[] =>
  d.hist && d.hist.length > 1 ? [P(spark(x, y, w, h, d.hist), 'var(--primary)', 2)] : []

/** The number, then its unit in small type right after it. */
function unitAfter(x: number, y: number, w: number, h: number, d: MetricData, max: number, o: TextOpts = {}) {
  const fs = fitFs(d.val, w - (d.u ? textW(d.u, 14) + 4 : 0), max)
  const out: TileNode[] = [T(x, y, w, h, d.val, { mono: true, fs, fw: 700, c: valC(d), ...o })]
  if (d.u) out.push(T(x + d.val.length * fs * 0.6 + 4, y, w, h, d.u, { fs: 14, c: 'var(--on-var)', ai: 'flex-end' }))
  return out
}
const dim = { fw: 700, c: 'var(--on-var)' } as const

export const FRAMETIME: MetricData = {
  label: 'Frametime',
  short: 'Frame',
  val: '6.9',
  u: 'ms',
  sub: 'max',
  sv: '14.2',
  hist: SPK,
}

export const VALUE: Kind<MetricData> = {
  name: 'Value',
  d: FRAMETIME,
  layouts: [
    L('compact', 'square', 52, 52, (W, H, d) => [
      T(6, 6, W - 12, 18, fitLabel(d, W - 12), dim),
      T(6, H - 30, W - 12, 26, d.val, {
        mono: true,
        fs: fitFs(d.val, W - 12, 22),
        fw: 700,
        ai: 'flex-end',
        c: valC(d),
      }),
    ]),
    L('full', 'square', 114, 114, (W, H, d) => [
      T(10, 8, W - 20, 20, fitLabel(d, W - 20), dim),
      ...unitAfter(10, 30, W - 20, 38, d, 34, { ai: 'flex-end' }),
      ...line(10, 74, W - 20, 18, d),
      T(10, H - 24, W - 20, 18, sub(d), { mono: true, c: 'var(--on-var)' }),
    ]),
    L('wide', 'wide', 114, 52, (W, _H, d) => [
      T(8, 4, W - 16, 20, fitLabel(d, W - 16), dim),
      ...unitAfter(8, 24, W - 16, 24, d, 22, { ai: 'flex-end' }),
      ...line(W * 0.6, 26, W * 0.4 - 10, 16, d),
    ]),
    L('wide-full', 'wide', 163, 74, (W, _H, d) => [
      T(10, 6, W - 20, 20, fitLabel(d, W - 20), dim),
      ...unitAfter(10, 28, W - 20, 34, d, 30, { ai: 'flex-end' }),
      ...line(W * 0.55, 30, W * 0.45 - 12, 26, d),
    ]),
    L('strip', 'strip', 176, 52, (W, H, d) => [
      T(10, 0, W * 0.45, H, fitLabel(d, W * 0.45, 14, 2), { ...dim, lc: 2 }),
      ...unitAfter(W * 0.45 + 6, 12, W * 0.55 - 16, 28, d, 24, { ai: 'flex-end' }),
    ]),
    ...(['tall', 'column'] as const).map((sh) => {
      const dy = sh === 'tall' ? 0 : 4
      return L<MetricData>('column', sh, 52, sh === 'tall' ? 114 : 176, (W, H, d) => [
        T(4, 6, W - 8, 34, fitLabel(d, W - 8, 14, 2), { ...dim, lc: 2, ta: 'center', ai: 'flex-start' }),
        T(2, 44 + dy, W - 4, 28, d.val, { mono: true, fs: fitFs(d.val, W - 4, 22), fw: 700, ta: 'center', c: valC(d) }),
        T(4, 72 + dy, W - 8, 18, d.u, { ta: 'center', c: 'var(--on-var)' }),
        ...line(8, 94 + dy * 2.5, W - 16, H - 102 - dy * 3.5, d),
      ])
    }),
    L('tall', 'tall', 114, 176, (W, H, d) => [
      T(10, 8, W - 20, 34, fitLabel(d, W - 20, 14, 2), { ...dim, lc: 2, ai: 'flex-start' }),
      ...unitAfter(10, 46, W - 20, 38, d, 34, { ai: 'flex-end' }),
      ...line(10, 96, W - 20, H - 140, d),
      T(10, H - 26, W - 20, 18, sub(d), { mono: true, c: 'var(--on-var)' }),
    ]),
  ],
}

/** The graph plate: history inset, a warn line at `warnAt` when there is one. */
function graph(x: number, y: number, w: number, h: number, R0: number, d: MetricData): TileNode[] {
  const out: TileNode[] = [
    { k: 'r', x, y, w, h, bg: 'var(--s2)', rad: Math.max(0, R0), op: 1 },
    ...line(x + 6, y + 8, w - 12, h - 16, d),
  ]
  if (d.warnAt !== undefined) {
    const wy = (y + 8 + (h - 16) * (1 - d.warnAt)).toFixed(1)
    out.push(P(`M${x + 6} ${wy} L${x + w - 6} ${wy}`, 'var(--warn)', 1.2, 0.7))
  }
  return out
}
const mono = { mono: true, c: 'var(--on-var)' } as const

export const GRAPH: Kind<MetricData> = {
  name: 'Graph',
  d: { ...FRAMETIME, hist: FTG, warnAt: 0.65 },
  layouts: [
    L('square', 'square', 114, 114, (W, H, d, c) => [
      T(10, 6, W - 20, 20, fitLabel(d, W - 20), dim),
      ...unitAfter(10, 24, W - 20, 24, d, 20, { ai: 'flex-end' }),
      ...graph(8, 52, W - 16, H - 82, c.R - 8, d),
      T(10, H - 24, W - 20, 18, sub(d), { ...mono, ta: 'right' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d, c) => [
      T(10, 6, W - 20, 20, fitLabel(d, W - 20), dim),
      ...unitAfter(10, 26, W - 20, 30, d, 26, { ai: 'flex-end' }),
      ...graph(8, 62, W - 16, H - 92, c.R - 8, d),
      T(10, H - 26, W - 20, 18, sub(d), mono),
    ]),
    L('wide', 'wide', 238, 114, (W, H, d, c) => [
      T(12, 6, W - 100, 22, fitLabel(d, W - 100), dim),
      ...unitAfter(W - 84, 4, 70, 26, d, 20, { ai: 'flex-end' }),
      ...graph(8, 34, W - 16, H - 62, c.R - 8, d),
      T(W - 112, H - 24, 100, 18, sub(d), { ...mono, ta: 'right' }),
    ]),
  ],
}

export const GPU_LOAD: MetricData = { label: 'GPU load', short: 'Load', val: '71', u: '%', f: 0.71, mark: 0.9 }

export const BAR: Kind<MetricData> = {
  name: 'Bar',
  d: GPU_LOAD,
  layouts: [
    L('wide', 'wide', 114, 52, (W, _H, d) => {
      const vw = textW(d.val + d.u, 16) + 6
      return [
        T(10, 3, W - 24 - vw, 26, fitLabel(d, W - 24 - vw), dim),
        T(W - 10 - vw, 3, vw, 26, d.val + d.u, { mono: true, fs: 16, fw: 700, ta: 'right', c: valC(d) }),
        ...pbar(10, 34, W - 20, 10, fill(d), d.mark, barC(d)),
      ]
    }),
    L('square', 'square', 114, 114, (W, H, d) => [
      T(10, 8, W - 20, 20, fitLabel(d, W - 20), dim),
      ...unitAfter(10, 32, W - 20, 40, d, 36, { ai: 'flex-end' }),
      ...pbar(10, H - 30, W - 20, 16, fill(d), d.mark, barC(d)),
    ]),
    L('strip', 'strip', 176, 52, (W, H, d) => [
      T(10, 0, 58, H, fitLabel(d, 58, 14, 2), { ...dim, lc: 2 }),
      ...pbar(74, 20, W - 140, 12, fill(d), d.mark, barC(d)),
      T(W - 60, 0, 50, H, d.val + d.u, { mono: true, fs: 16, fw: 700, ta: 'right', c: valC(d) }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d) => [
      T(10, 8, W - 20, 34, fitLabel(d, W - 20, 14, 2), { ...dim, lc: 2, ai: 'flex-start' }),
      ...unitAfter(10, 46, W - 20, 40, d, 36, { ai: 'flex-end' }),
      ...pbar(10, H - 34, W - 20, 20, fill(d), d.mark, barC(d)),
    ]),
  ],
}

export const GPU_TEMP: MetricData = {
  label: 'GPU temp',
  short: 'Temp',
  val: '77',
  u: '°',
  f: 77 / 95,
  sub: 'limit 88°',
}

function gauge(cx: number, cy: number, r: number, sw: number, d: MetricData, vfs: number): TileNode[] {
  const f = fill(d)
  return [
    P(arc(cx, cy, r, 1), 'var(--track)', sw),
    P(arc(cx, cy, r, f), barC(d), sw),
    T(cx - r, cy - vfs * 0.62, 2 * r, vfs * 1.2, d.val + d.u, {
      mono: true,
      fs: vfs,
      fw: 700,
      ta: 'center',
      c: valC(d),
    }),
  ]
}
/** A small arc + value + label, centred as one block. */
function mini(W: number, _H: number, d: MetricData, r: number, vfs: number, tw: number): TileNode[] {
  const f = fill(d)
  const x0 = Math.max(4, (W - (2 * r + 12 + tw)) / 2)
  const cx = x0 + r + 3
  return [
    P(arc(cx, 28, r, 1), 'var(--track)', 5),
    P(arc(cx, 28, r, f), barC(d), 5),
    T(cx + r + 9, 3, tw, 26, d.val + d.u, { mono: true, fs: vfs, fw: 700, c: valC(d) }),
    T(cx + r + 9, 27, tw, 20, fitLabel(d, tw), dim),
  ]
}

export const SPEEDO: Kind<MetricData> = {
  name: 'Speedometer',
  d: GPU_TEMP,
  layouts: [
    L('wide', 'wide', 114, 52, (W, H, d) =>
      mini(W, H, d, 17, 20, Math.min(W - 58, Math.max(textW(d.label, 14), 52) + 4)),
    ),
    L('strip', 'strip', 176, 52, (W, H, d) => mini(W, H, d, 19, 22, 100)),
    L('square', 'square', 114, 114, (W, H, d) => [
      ...gauge(W / 2, H / 2 - 2, Math.min(W, H) * 0.36, 8, d, 24),
      T(10, H - 26, W - 20, 20, fitLabel(d, W - 20), { ...dim, ta: 'center' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d) => {
      const r = (W - 24) / 2
      const y0 = (H - (2 * r + 46)) / 2
      return [
        ...gauge(W / 2, y0 + r, r, 9, d, 26),
        T(10, y0 + 2 * r + 4, W - 20, 20, fitLabel(d, W - 20), { fw: 700, ta: 'center' }),
        T(10, y0 + 2 * r + 24, W - 20, 18, d.sub ?? '', { ...mono, ta: 'center' }),
      ]
    }),
  ],
}
