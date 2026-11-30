// Metric kinds (canon «Tile sizing» §02, `tile-sizing.js` round 11): labels drop to their short forms, never break
// inside a word; the number keeps its unit right after it and shrinks before it clips; lines are the real history.
import { type Kind, L } from './kind'
import { EF, fitLab, fits, type Labelled, P, type Paint, R, T, type TextOpts, type TileNode, tw } from './nodes'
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
/** A metric's label: full contrast, semibold (user 2026-11-30, as the old tiles). */
const lab = { fw: 600, c: 'var(--on)' } as const
const mono = { mono: true, c: 'var(--on-var)' } as const
/** The recent readings as a line — nothing without at least two. */
const line = (x: number, y: number, w: number, h: number, d: MetricData): TileNode[] =>
  d.hist && d.hist.length > 1 ? [P(spark(x, y, w, h, d.hist), 'var(--primary)', 2)] : []

/** A reading's size: `max`, smaller (to the 11 floor) when it's too wide for `w`. */
const vfs = (s: string, w: number, max: number) => Math.max(11, Math.min(max, w / tw(s, 1, true)))
/** The number, then its unit in small type right after it; the number steps down until both fit. */
function unitAfter(x: number, y: number, w: number, h: number, d: MetricData, fs0: number, o: TextOpts = {}) {
  const uw = d.u ? Math.max(tw(d.u, EF(14)) + 4, EF(14) * 1.4) : 0
  const wide = (fs: number) => tw(d.val, EF(fs), true) + 2 + (uw ? uw + 4 : 0) > w
  let fs = fs0
  while (fs > 11 && (wide(fs) || (fs > 14 && EF(fs) * 1.05 > h))) fs--
  const vw = tw(d.val, EF(fs), true) + 2
  const out: TileNode[] = [T(x, y, vw, h, d.val, { mono: true, fs, fw: 700, c: valC(d), big: true, ...o })]
  if (uw) out.push(T(x + vw + 4, y, uw, h, d.u, { fs: 14, c: 'var(--on-var)', ai: o.ai }))
  return out
}

export const FRAMETIME: MetricData = {
  label: 'Frametime',
  val: '6.9',
  u: 'ms',
  sub: 'max',
  sv: '14.2',
  hist: SPK,
}

/**
 * 2×1 (user 2026-11-30: the old tile's type): the label 13 top-left; the number up to 36 bottom-right with its unit at
 * 0.55 of it; the recent line on the number's left when there's room for one.
 */
function wideVal(W: number, H: number, d: MetricData): TileNode[] {
  const p = 14
  const uw = (fs: number) => (d.u ? tw(d.u, fs * 0.55) * 1.05 + 3 : 0)
  const need = (fs: number) => tw(d.val, fs, true) + uw(fs)
  let fs = Math.min(36, H - 32)
  while (fs > 14 && need(fs) > W - 2 * p) fs--
  const vw = tw(d.val, fs, true)
  const x = W - p - need(fs)
  const y = H - 8 - fs
  const lw = x - p - 10
  return [
    T(p, 6, W - 2 * p, 18, fitLab(d, W - 2 * p), { ...lab, fs: 13 }),
    T(x, y, vw, fs, d.val, { mono: true, fs, fw: 700, c: valC(d), ai: 'flex-end' }),
    ...(d.u ? [T(x + vw + 3, y, uw(fs) - 3, fs, d.u, { fs: fs * 0.55, c: 'var(--on-var)', ai: 'flex-end' })] : []),
    ...(lw >= 24 ? line(p, y + fs * 0.25, lw, fs * 0.6, d) : []),
  ]
}

/** A narrow column: two-line label, the number, its unit, the line under them. */
const column = (dy: number) => (W: number, H: number, d: MetricData) => [
  T(4, 6, W - 8, 34, fitLab(d, W - 8), { ...lab, lc: 2, ta: 'center', ai: 'flex-start' }),
  T(2, 42 + dy, W - 4, 28, d.val, {
    mono: true,
    fs: vfs(d.val, W - 4, 22),
    fw: 700,
    ta: 'center',
    c: valC(d),
    big: true,
  }),
  T(4, 70 + dy, W - 8, 18, d.u, { ta: 'center', c: 'var(--on-var)' }),
  ...line(8, 92 + 2 * dy, W - 16, H - 100 - 3 * dy, d),
]

export const VALUE: Kind<MetricData> = {
  name: 'Value',
  d: FRAMETIME,
  layouts: [
    L('compact', 'square', 52, 52, (W, H, d) => [
      T(6, 6, W - 12, 18, fitLab(d, W - 12), lab),
      T(6, H - 28, W - 12, 27, d.val, {
        mono: true,
        fs: vfs(d.val, W - 12, 22),
        fw: 700,
        ai: 'flex-end',
        c: valC(d),
        big: true,
      }),
    ]),
    L('full', 'square', 114, 114, (W, H, d) => [
      T(10, 8, W - 20, 20, fitLab(d, W - 20), lab),
      ...unitAfter(10, 30, W - 20, 38, d, 34, { ai: 'flex-end' }),
      ...line(10, 74, W - 20, 14, d),
      T(10, H - 22, W - 20, 18, sub(d), mono),
    ]),
    L('wide', 'wide', 114, 52, wideVal),
    L('wide-full', 'wide', 163, 74, wideVal),
    L('strip', 'strip', 176, 52, (W, H, d) => [
      T(10, 2, W * 0.45 - 6, H - 4, fitLab(d, W * 0.45 - 6), { ...lab, lc: 2 }),
      ...unitAfter(W * 0.45 + 8, 12, W * 0.55 - 18, 28, d, 24, { ai: 'flex-end' }),
    ]),
    L('column', 'tall', 52, 114, column(0)),
    L('column', 'column', 52, 176, column(4)),
    L('tall', 'tall', 114, 176, (W, H, d) => [
      T(10, 8, W - 20, 34, fitLab(d, W - 20), { ...lab, lc: 2, ai: 'flex-start' }),
      ...unitAfter(10, 46, W - 20, 38, d, 34, { ai: 'flex-end' }),
      ...line(10, 96, W - 20, H - 140, d),
      T(10, H - 26, W - 20, 18, sub(d), mono),
    ]),
  ],
}

/** The graph plate: history inset, a warn line at `warnAt` when there is one. */
function graph(x: number, y: number, w: number, h: number, R0: number, d: MetricData): TileNode[] {
  const out: TileNode[] = [R(x, y, w, h, 'var(--s2)', R0), ...line(x + 8, y + 8, w - 16, h - 16, d)]
  if (d.warnAt !== undefined) {
    const wy = (y + 8 + (h - 16) * (1 - d.warnAt)).toFixed(1)
    out.push(P(`M${x + 8} ${wy} L${x + w - 8} ${wy}`, 'var(--warn)', 1.2, 0.7))
  }
  return out
}

export const GRAPH: Kind<MetricData> = {
  name: 'Graph',
  d: { ...FRAMETIME, hist: FTG, warnAt: 0.65 },
  layouts: [
    L('square', 'square', 114, 114, (W, H, d, c) => [
      T(10, 6, W - 20, 20, fitLab(d, W - 20), lab),
      ...unitAfter(10, 26, W - 20, 24, d, 20, { ai: 'flex-end' }),
      ...graph(8, 54, W - 16, H - 84, c.R - 8, d),
      T(10, H - 24, W - 20, 18, sub(d), { ...mono, ta: 'right' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d, c) => [
      T(10, 6, W - 20, 20, fitLab(d, W - 20), lab),
      ...unitAfter(10, 27, W - 20, 32, d, 26, { ai: 'flex-end' }),
      ...graph(8, 62, W - 16, H - 92, c.R - 8, d),
      T(10, H - 26, W - 20, 18, sub(d), mono),
    ]),
    L('wide', 'wide', 176, 114, (W, H, d, c) => {
      const vw = tw(d.val, 20, true) + tw(d.u, 14) + 12
      const s = sub(d)
      const sw = tw(s, 14, true) + 4
      return [
        T(12, 6, W - 24 - vw - 8, 22, fitLab(d, W - 24 - vw - 8), lab),
        ...unitAfter(W - 12 - vw, 4, vw, 26, d, 20, { ai: 'flex-end' }),
        ...graph(8, 34, W - 16, H - 62, c.R - 8, d),
        T(W - 12 - sw, H - 24, sw, 18, s, { ...mono, ta: 'right' }),
      ]
    }),
  ],
}

export const GPU_LOAD: MetricData = { label: 'GPU load', val: '71', u: '%', f: 0.71, mark: 0.9 }

export const BAR: Kind<MetricData> = {
  name: 'Bar',
  d: GPU_LOAD,
  layouts: [
    L('wide', 'wide', 114, 52, (W, _H, d) => {
      const vw = tw(d.val + d.u, 16, true) + 6
      return [
        T(10, 3, W - 24 - vw, 26, fitLab(d, W - 24 - vw), lab),
        T(W - 10 - vw, 3, vw, 26, d.val + d.u, { mono: true, fs: 16, fw: 700, ta: 'right', c: valC(d), big: true }),
        ...pbar(10, 34, W - 20, 10, fill(d), d.mark, barC(d)),
      ]
    }),
    L('square', 'square', 114, 114, (W, H, d) => [
      T(10, 8, W - 20, 20, fitLab(d, W - 20), lab),
      ...unitAfter(10, 32, W - 20, 40, d, 36, { ai: 'flex-end' }),
      ...pbar(10, H - 30, W - 20, 16, fill(d), d.mark, barC(d)),
    ]),
    L('strip', 'strip', 176, 52, (W, H, d) => {
      const vw = tw(d.val + d.u, 16, true) + 6
      const lw = Math.min(70, W * 0.3)
      return [
        T(10, 2, lw, H - 4, fitLab(d, lw), { ...lab, lc: 2 }),
        ...pbar(lw + 18, 20, W - lw - 36 - vw, 12, fill(d), d.mark, barC(d)),
        T(W - 10 - vw, 0, vw, H, d.val + d.u, { mono: true, fs: 16, fw: 700, ta: 'right', c: valC(d), big: true }),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, H, d) => [
      T(10, 8, W - 20, 34, fitLab(d, W - 20), { ...lab, lc: 2, ai: 'flex-start' }),
      ...unitAfter(10, 46, W - 20, 40, d, 36, { ai: 'flex-end' }),
      ...pbar(10, H - 34, W - 20, 20, fill(d), d.mark, barC(d)),
    ]),
    // The vertical bar: label, number and unit on top, the bar filling up from the bottom.
    L('column', 'column', 52, 176, (W, H, d) => {
      const by = 90
      const bh = H - by - 10
      const bw = 18
      const bx = (W - bw) / 2
      const f = fill(d)
      return [
        T(4, 6, W - 8, 34, fitLab(d, W - 8), { ...lab, lc: 2, ta: 'center', ai: 'flex-start' }),
        T(2, 42, W - 4, 26, d.val, {
          mono: true,
          fs: vfs(d.val, W - 4, 20),
          fw: 700,
          ta: 'center',
          c: valC(d),
          big: true,
        }),
        T(2, 68, W - 4, 18, d.u, { ta: 'center', c: 'var(--on-var)' }),
        R(bx, by, bw, bh, 'var(--track)', bw / 2),
        R(bx, by + bh * (1 - f), bw, bh * f, barC(d), bw / 2),
        ...(d.mark !== undefined ? [R(bx - 5, by + bh * (1 - d.mark) - 1, bw + 10, 2, 'var(--on-var)', 1)] : []),
      ]
    }),
  ],
}

export const GPU_TEMP: MetricData = {
  label: 'GPU temp',
  val: '77',
  u: '°',
  f: 77 / 95,
  sub: 'limit 88°',
}

function gauge(cx: number, cy: number, r: number, sw: number, d: MetricData, fs: number): TileNode[] {
  return [
    P(arc(cx, cy, r, 1), 'var(--track)', sw),
    P(arc(cx, cy, r, fill(d)), barC(d), sw),
    T(cx - r * 0.8, cy - fs * 0.65, r * 1.6, fs * 1.3, d.val + d.u, {
      mono: true,
      fs: vfs(d.val + d.u, r * 1.6, fs),
      fw: 700,
      ta: 'center',
      c: valC(d),
      big: true,
    }),
  ]
}
/** A small arc + value + label, as one block. */
const mini = (x0: number, cy: number, r: number, vfs0: number, w: number, d: MetricData): TileNode[] => [
  P(arc(x0 + r + 3, cy, r, 1), 'var(--track)', 5),
  P(arc(x0 + r + 3, cy, r, fill(d)), barC(d), 5),
  T(x0 + 2 * r + 12, cy - 25, w, 26.4, d.val + d.u, {
    mono: true,
    fs: vfs(d.val + d.u, w, vfs0),
    fw: 700,
    c: valC(d),
    big: true,
  }),
  T(x0 + 2 * r + 12, cy + 1.5, w, 20, fitLab(d, w), lab),
]

export const SPEEDO: Kind<MetricData> = {
  name: 'Speedometer',
  d: GPU_TEMP,
  layouts: [
    L('wide', 'wide', 114, 52, (W, _H, d) => {
      const w = Math.min(W - 58, Math.max(tw(d.label, 14), 52) + 4)
      return mini(Math.max(4, (W - (46 + w)) / 2), 28, 17, 20, w, d)
    }),
    L('wide-l', 'wide', 176, 114, (W, H, d) => {
      const r = ((H - 24) / 2) * 0.9
      const cx = 10 + r + 4
      const x1 = cx + r + 12
      const w1 = W - x1 - 8
      const lab = fitLab(d, w1)
      const s = sub(d)
      return [
        ...gauge(cx, H / 2 + 4, r, 9, d, 22),
        T(x1, H / 2 - 30, w1, 40, lab, { fs: 16, fw: 700, lc: 2, ai: 'flex-end' }),
        ...(fits(s, w1, 18, 14) ? [T(x1, H / 2 + 12, w1, 18, s, { c: 'var(--on-var)' })] : []),
      ]
    }),
    L('strip', 'strip', 176, 52, (W, _H, d) => mini((W - 150) / 2, 28, 19, 22, 100, d)),
    L('square', 'square', 114, 114, (W, H, d) => [
      ...gauge(W / 2, H / 2 - 2, Math.min(W, H) * 0.36, 8, d, 24),
      T(10, H - 26, W - 20, 20, fitLab(d, W - 20), { ...lab, ta: 'center' }),
    ]),
    L('tall', 'tall', 114, 176, (W, H, d) => {
      const r = (W - 24) / 2
      const y0 = (H - (2 * r + 46)) / 2
      return [
        ...gauge(W / 2, y0 + r, r, 9, d, 26),
        T(10, y0 + 2 * r + 4, W - 20, 20, fitLab(d, W - 20), { fw: 700, ta: 'center' }),
        T(10, y0 + 2 * r + 24, W - 20, 18, sub(d), { ...mono, ta: 'center' }),
      ]
    }),
  ],
}
