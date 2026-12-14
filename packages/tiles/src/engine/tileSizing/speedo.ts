// The Speedometer (canon rounds 13–16): its layouts keep their text at real size (`realText`); 3×2 is the old ring in
// real px. The arc takes the reading's zone colour; the number sits on the ring's centre with its unit under it.
import { type Kind, L } from './kind'
import type { MetricData } from './metrics'
import { fill, LB, valC } from './metricsReal'
import { EF, fits, kk, nLines, P, type Paint, T, type TileNode, tw } from './nodes'
import { arc } from './parts'

export const GPU_TEMP: MetricData = { label: 'GPU temp', val: '77', u: '°C', f: 77 / 95, sub: 'limit 88°' }

/** The arc's colour: its zone (round 16, as the board) — ok green unless the reading is in a zone. */
const zoneC = (d: MetricData): Paint => d.c ?? 'var(--ok)'

/** The number on a gauge's centre, its unit centred under it. */
function gNum(cx: number, cy: number, r: number, d: MetricData, f: number): TileNode[] {
  const uf = Math.max(11 * kk(), f * 0.3)
  const out: TileNode[] = [
    T(cx - r * 0.8, cy - f * 0.5, r * 1.6, f, d.val, {
      mono: true,
      fs: f,
      fw: 700,
      big: true,
      ls: -0.06,
      ta: 'center',
      fit: false,
      deco: true,
      c: valC(d),
    }),
  ]
  if (d.u)
    out.push(
      T(cx - r * 0.6, cy + f * 0.5, r * 1.2, uf * 1.2, d.u, {
        fs: uf,
        c: 'var(--on-var)',
        ta: 'center',
        fit: false,
        big: true,
      }),
    )
  return out
}

/** 3×2 (the old tile, real px): the ring, the number in it, the label inside the ring if it fits, else under it. */
function speedoOld(W: number, H: number, d: MetricData): TileNode[] {
  const D0 = Math.min(W - 24, H - 24)
  const r = D0 * 0.42
  const sw = ((D0 < 150 ? 10 : 8) * D0) / 100
  const cx = W / 2
  const cy = H / 2
  const u = d.u
  let fs = Math.round(D0 * 0.3)
  while (fs > 11 && tw(d.val, fs, true) + (u ? tw(u, Math.max(11, fs * 0.45)) : 0) > r * 1.5) fs -= 0.5
  const lh = 14 * 1.2
  const uh = u ? Math.max(11, fs * 0.3) * 1.2 - fs * 0.05 : 0
  const y0 = cy - (fs * 1.15 + uh + 2 + lh) / 2 + 2
  const ly = y0 + fs * 1.15 + uh + 2
  const ri = r - sw / 2 - 3
  const dy = Math.max(Math.abs(ly - cy), Math.abs(ly + lh - cy))
  const cw = dy < ri ? 2 * Math.sqrt(ri * ri - dy * dy) : 0
  const fitIn = (f0: number) => tw(d.label, f0) <= cw * 0.96
  let lf = 14
  while (lf > 11 && !fitIn(lf)) lf -= 0.5
  const out: TileNode[] = [
    P(arc(cx, cy, r, 1), 'var(--track)', sw),
    P(arc(cx, cy, r, fill(d)), zoneC(d), sw),
    ...gNum(cx, y0 + fs * 0.6, r, d, fs),
  ]
  if (cw > 0 && fitIn(lf)) return [...out, T(cx - cw / 2, ly, cw, lh, d.label, { fs: lf, ...LB, ta: 'center' })]
  // Under the ring's open ends (a 3×2 box always has the room: H ≥ 74 is enough).
  const by = cy + r * Math.SQRT1_2 + sw / 2 + 2
  let bf = 13
  while (bf > 11 && tw(d.label, bf) > W - 16) bf -= 0.5
  return [...out, T(8, by, W - 16, bf * 1.2, d.label, { fs: bf, ...LB, ta: 'center' })]
}

/** The unit's size: .38 of the number, at most 13 real, at least 11 real. */
const unitFs = (vfs: number) => Math.max(11 * kk(), Math.min(vfs * 0.38, 13 * Math.min(1, kk())))
/** The reading from `x` with its unit (.38 of it, ≤ 13 real) after it, its baseline mid-box. */
function vU(x: number, y: number, h: number, d: MetricData, vfs: number) {
  const uf = unitFs(vfs)
  const vw = tw(d.val, vfs, true)
  const yb = y + h / 2 + vfs * 0.6
  const out = [
    T(x, yb - vfs * 1.2, vw + 1, vfs * 1.2, d.val, {
      mono: true,
      fs: vfs,
      fw: 700,
      big: true,
      ls: -0.06,
      fit: false,
      c: d.c,
    }),
  ]
  if (d.u)
    out.push(
      T(x + vw + 1, yb - uf * 1.25 - vfs * 0.1, tw(d.u, uf) + 4, uf * 1.25, d.u, {
        fs: uf,
        c: 'var(--on-var)',
        fit: false,
      }),
    )
  return out
}
/** What a gauge's text column really takes: the label or the reading with its unit (round 16 centring). */
const gtW = (d: MetricData, vfs: number) =>
  Math.max(tw(d.label, EF(14)), tw(d.val, EF(vfs), true) + (d.u ? tw(d.u, unitFs(vfs)) + 2 : 0))

/** The ring and the number on its centre; the number steps down until it fits the ring. */
function gauge(cx: number, cy: number, r: number, sw: number, d: MetricData, vfs: number): TileNode[] {
  let f = vfs
  while (f > EF(0) && tw(d.val, f, true) > r * 1.56) f -= 0.5
  return [P(arc(cx, cy, r, 1), 'var(--track)', sw), P(arc(cx, cy, r, d.f ?? 0), zoneC(d), sw), ...gNum(cx, cy, r, d, f)]
}
/** A small arc at x0 beside the reading over the label (the text from `tx`, `w` wide). */
const mini = (
  x0: number,
  r: number,
  tx: number,
  w: number,
  vy: number,
  vh: number,
  ly: number,
  vfs: number,
  d: MetricData,
) => [
  P(arc(x0 + r + 3, 28, r, 1), 'var(--track)', 5),
  P(arc(x0 + r + 3, 28, r, d.f ?? 0), zoneC(d), 5),
  ...vU(tx, vy, vh, d, vfs),
  T(tx, ly, w, 20, d.label, { c: 'var(--on)' }),
]

export const SPEEDO: Kind<MetricData> = {
  name: 'Speedometer',
  d: GPU_TEMP,
  realText: true,
  // 3×2: the old ring (round 13).
  route: (fw, fh) => (fw === 3 && fh === 2 ? 'old' : null),
  old: speedoOld,
  layouts: [
    // 2×1 / 3×1 (round 16): the arc + text group centred on what the text really takes.
    L('wide', 'wide', 114, 52, (W, _H, d) => {
      const w = Math.min(W - 58, gtW(d, 20) + 4)
      const x0 = Math.max(4, (W - (46 + w)) / 2)
      return mini(x0, 17, x0 + 46, w, 7, 24, 30, 20, d)
    }),
    L('wide-l', 'wide', 176, 114, (W, H, d) => {
      const r = ((H - 24) / 2) * 0.9
      const cx = 10 + r + 4
      const x1 = cx + r + 12
      const w1 = W - x1 - 8
      const s = [d.sub, d.sv].filter(Boolean).join(' ')
      return [
        ...gauge(cx, H / 2 + 4, r, 9, d, Math.min(34, r * 0.8)),
        T(x1, H / 2 - 30, w1, 40, d.label, { fs: 16, lc: nLines(d.label, w1, EF(16)), ai: 'flex-end' }),
        ...(fits(s, w1, 18, 14) ? [T(x1, H / 2 + 12, w1, 18, s, { c: 'var(--on-var)' })] : []),
      ]
    }),
    L('strip', 'strip', 176, 52, (W, _H, d) => {
      const w = Math.min(W - 62, gtW(d, 22) + 4)
      const x0 = (W - (54 + w)) / 2
      return mini(x0, 19, x0 + 54, w, 6, 26.4, 31.5, 22, d)
    }),
    L('square', 'square', 114, 114, (W, H, d) => {
      const r = Math.min(W, H) * 0.36
      return [
        ...gauge(W / 2, H / 2 - 2, r, 8, d, Math.min(40, r * 0.8)),
        T(10, H - 26, W - 20, 20, d.label, { c: 'var(--on)', ta: 'center' }),
      ]
    }),
    L('tall', 'tall', 114, 176, (W, H, d) => {
      const r = (W - 24) / 2
      const y0 = (H - (2 * r + 46)) / 2
      return [
        ...gauge(W / 2, y0 + r, r, 9, d, Math.min(44, r * 0.8)),
        T(10, y0 + 2 * r + 4, W - 20, 20, d.label, { ta: 'center' }),
        T(10, y0 + 2 * r + 24, W - 20, 18, [d.sub, d.sv].filter(Boolean).join(' '), {
          mono: true,
          c: 'var(--on-var)',
          ta: 'center',
        }),
      ]
    }),
  ],
}
