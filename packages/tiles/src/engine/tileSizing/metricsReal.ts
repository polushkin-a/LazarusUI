// Metric tiles in real px (canon rounds 13–16 `valueB` / `barB` / `graphB` / the speedometer's 3×2): the old tiles'
// type on the sizing engine. A reading is mono 700 at −0.06 em with its unit small and --on-var right after it.
import type { Ctx } from './kind'
import type { MetricData } from './metrics'
import { P, type Paint, R, T, type TileNode, tw } from './nodes'
import { spark } from './parts'
import { tbOpt } from './textBlock'
import { txt } from '../text'

/** A metric's label: full contrast, semibold (user 2026-11-30, as the old tiles). */
export const LB = { fw: 600, c: 'var(--on)' } as const
export const valC = (d: MetricData): Paint => d.c ?? 'var(--on)'
const barC = (d: MetricData): Paint => d.c ?? 'var(--primary)'
export const fill = (d: MetricData) => Math.max(0, Math.min(1, d.f ?? 0))
const subTxt = (d: MetricData) => [d.sub, d.sv].filter(Boolean).join(' ')
/** The recent readings as a line — nothing without at least two. */
const line = (x: number, y: number, w: number, h: number, d: MetricData): TileNode[] =>
  d.hist && d.hist.length > 1 ? [P(spark(x, y, w, h, d.hist), 'var(--primary)', 2)] : []

/** Width of a reading in em (mono 0.6) plus its unit at `ur` of it. */
const chw = (v: string, u: string, ur: number) => v.length * 0.6 + (u ? u.length * ur * 0.62 + 0.1 : 0)
/** The size a reading takes to fit `avail`, held to min…max. */
const fitV = (v: string, u: string, avail: number, max: number, min: number, ur = 0.55) =>
  Math.max(min, Math.min(max, Math.floor(avail / chw(v, u, ur))))

interface NumOpts {
  /** Unit size, × the number (0.55), at most `umax`. */
  ur?: number
  umax: number
  /** Gap between number and unit (1). */
  ug?: number
  al?: 'left' | 'center' | 'right'
  c: Paint
}
/** The reading with its baseline at `yb`: the number, then the unit right after it. */
function numU(x: number, yb: number, w: number, v: string, u: string, fs: number, o: NumOpts) {
  const uf = Math.max(11, Math.min(o.umax, fs * (o.ur ?? 0.55)))
  const vw = tw(v, fs, true)
  const uw = u ? tw(u, uf) + 2 : 0
  const g = u ? (o.ug ?? 1) : 0
  const tot = vw + g + uw
  const x0 = o.al === 'right' ? x + w - tot : o.al === 'center' ? x + (w - tot) / 2 : x
  const out: TileNode[] = [
    T(x0, yb - fs * 1.15, vw + 1, fs * 1.15, v, {
      mono: true,
      fs,
      fw: 700,
      c: o.c,
      ls: -0.06,
      big: true,
      tight: true,
      fit: false,
    }),
  ]
  if (u)
    out.push(T(x0 + vw + g, yb - uf * 1.2 - fs * 0.08, uw + 1, uf * 1.2, u, { fs: uf, c: 'var(--on-var)', fit: false }))
  return { out, w: tot }
}

/** Value: 1×1 · a column · 2×1 / strip · 2×2 and up. `noSpark`: the bar's small form draws its own bar instead. */
export function valueB(W: number, H: number, d: MetricData, noSpark = false): TileNode[] {
  const vc = valC(d)
  const u = d.u
  if (W < 100 && H < 100) {
    // 1×1: the label stays.
    const p = 6
    const lh = 12.5 * 1.2
    const fs = Math.max(11, Math.min(24, (H - 2 * p - lh - 2) / 1.15, fitV(d.val, u, W - 2 * p, 24, 11, 0.5)))
    const blk = lh + 2 + fs * 1.15
    const y0 = (H - blk) / 2
    return [
      T(p, y0, W - 2 * p, lh, d.label, { fs: 12.5, ...LB, ta: 'center' }),
      ...numU(p, y0 + blk, W - 2 * p, d.val, u, fs, { al: 'center', ur: 0.5, umax: 12, c: vc }).out,
    ]
  }
  if (W < 100) return valueCol(W, H, d, noSpark)
  if (H < 100) return valueRow(W, H, d)
  const px = 16
  const py = 14
  const g = Math.max(1, Math.min(W / 164, H / 164))
  const len = d.val.length + (u ? Math.min(u.trim().length, 4) * 0.45 : 0)
  const base = (len <= 3 ? 60 : len <= 4.5 ? 50 : len <= 6 ? 42 : 34) * g
  const labH = 13 * 1.2 + 2
  const secH = d.sub && d.sv ? 17 + 6 : 0
  const spH = 20
  let avail = H - 2 * py - labH - secH - spH
  const sp = avail >= 30 && (d.hist?.length ?? 0) > 1
  if (!sp) avail += spH
  const fs = Math.max(11, Math.min(base, fitV(d.val, u, W - 2 * px - 3, base, 11, 0.38), avail / 1.15))
  const yb = py + labH + (avail + fs * 1.15) / 2
  const out: TileNode[] = [
    T(px, py, W - 2 * px, 13 * 1.2, d.label, { fs: 13, ...LB }),
    ...numU(px, yb, W - 2 * px, d.val, u, fs, { ur: 0.38, umax: 60 * 0.38, ug: 3, c: vc }).out,
  ]
  if (sp) out.push(...line(px, H - py - secH - spH, W - 2 * px, spH, d))
  if (d.sub && d.sv) {
    const y = H - py - 17
    const vw = tw(d.sv, 14, true) + 4
    out.push(
      T(px, y, W - 2 * px - vw - 8, 17, d.sub, { fs: 12, c: 'var(--on-var)' }),
      T(W - px - vw, y, vw, 17, d.sv, { mono: true, fs: 14, fw: 700, ta: 'right' }),
    )
  }
  return out
}

/** A column (1×2 and taller): the label (2 lines), the number, its unit, the line under — one block, centred. */
function valueCol(W: number, H: number, d: MetricData, noSpark: boolean): TileNode[] {
  const p = 6
  const u = d.u
  const nl = d.val.length
  const g = Math.max(1, Math.min(W / 74, 1.6))
  const base = (nl <= 3 ? 24 : nl <= 4 ? 21 : 18) * g
  const fs = Math.min(base, fitV(d.val, '', W - 2 * p, base, 11))
  const uh = u ? 12 * 1.2 + 3 : 0
  // H ≥ 100 here, so the label always keeps a line.
  const lab = tbOpt(p, 0, W - 2 * p, H - 20 - fs * 1.15 - 7 - uh, [{ txt: d.label, fs: 12.5, ...LB, lcMax: 2 }], {
    ta: 'center',
  })
  const blk = lab.h + 7 + fs * 1.15 + uh
  const spk = !noSpark && H - blk - 20 >= 22 && (d.hist?.length ?? 0) > 1
  const skH = spk ? Math.min(40, H - 20 - blk - 8) : 0
  // Round 16: the whole block centred (board), the line under it.
  let y = (H - blk - (spk ? 8 + skH : 0)) / 2
  const out: TileNode[] = lab.out.map((n) => ({ ...n, y: n.y + y }))
  y += lab.h + 7
  out.push(
    T(p, y, W - 2 * p, fs * 1.15, d.val, {
      mono: true,
      fs,
      fw: 700,
      ta: 'center',
      c: valC(d),
      ls: -0.06,
      big: true,
      tight: true,
    }),
  )
  y += fs * 1.15 + 3
  if (u) out.push(T(p, y, W - 2 * p, 12 * 1.2, u, { fs: 12, c: 'var(--on-var)', ta: 'center' }))
  if (spk) out.push(...line(p + 2, y + (u ? 12 * 1.2 : 0) + 8, W - 2 * p - 4, skH, d))
  return out
}

/** A row (2×1, strips): the label left, the number right (strips: on one line). */
function valueRow(W: number, H: number, d: MetricData): TileNode[] {
  const px = 14
  const u = d.u
  const vc = valC(d)
  const g = Math.max(1, H / 74)
  const lw = tw(d.label, 13) + 10
  if (W > 2.75 * H) {
    const fs = Math.min(fitV(d.val, u, W - 2 * px - lw, 30 * g, 11), (H - 12) / 1.15)
    const yb = H / 2 + fs * 0.5
    const n = numU(px, yb, W - 2 * px, d.val, u, fs, { al: 'right', umax: 30 * 0.55, c: vc })
    return [T(px, yb - 13 * 1.2 - fs * 0.05, W - 2 * px - n.w - 10, 13 * 1.2, d.label, { fs: 13, ...LB }), ...n.out]
  }
  const vl = d.val.length + u.trim().length * 0.5
  const fs = Math.max(
    11,
    Math.min(fitV(d.val, u, W - 2 * px, (vl <= 4 ? 36 : 32) * g, 11), (H - 12 - 13 * 1.2 - 2) / 1.15),
  )
  const blk = 13 * 1.2 + 2 + fs * 1.15
  const y0 = (H - blk) / 2
  const n = numU(px, y0 + blk, W - 2 * px, d.val, u, fs, { al: 'right', umax: 36 * 0.55, c: vc })
  // 2×1: the recent line beside the number.
  const sw0 = W - 2 * px - n.w - 12
  const sh0 = Math.min(18, fs * 0.7)
  return [
    T(px, y0, W - 2 * px, 13 * 1.2, d.label, { fs: 13, ...LB }),
    ...n.out,
    ...(sw0 >= 24 ? line(px, y0 + blk - sh0 - 3, sw0, sh0, d) : []),
  ]
}

/** Bar: a column with the bar standing (1×3+) · the small value over a thin bar · a row · 2×2 and up. */
export function barB(W: number, H: number, d: MetricData, c: Ctx): TileNode[] {
  const vc = valC(d)
  const bc = barC(d)
  const f = fill(d)
  const u = d.u
  if (W < 100) {
    if (H < 150) {
      const v = valueB(W, H - 12, d, true)
      return [...v, R(8, H - 12, W - 16, 6, 'var(--track)', 3), R(8, H - 12, (W - 16) * f, 6, bc, 3)]
    }
    return barCol(W, H, d)
  }
  if (H < 100) {
    const px = 14
    const g = Math.max(1, H / 74)
    const lw = tw(d.label, 13) + 10
    const fs = Math.max(
      11,
      Math.min(fitV(d.val, u, W - 2 * px - lw, (W > 2.75 * H ? 30 : 26) * g, 11), (H - 12 - 15) / 1.15),
    )
    const rh = Math.max(13 * 1.2, fs * 1.15)
    const bt = c.fw === 3 ? 8 : 10
    const y0 = (H - (rh + 7 + bt)) / 2
    const yb = y0 + rh
    const n = numU(px, yb, W - 2 * px, d.val, u, fs, { al: 'right', umax: 30 * 0.55, c: vc })
    const by = yb + 7
    const bw = W - 2 * px
    return [
      T(px, yb - 13 * 1.2 - fs * 0.05, W - 2 * px - n.w - 10, 13 * 1.2, d.label, { fs: 13, ...LB }),
      ...n.out,
      R(px, by, bw, bt, 'var(--track)', bt / 2),
      R(px, by, bw * f, bt, bc, bt / 2),
      ...(d.mark !== undefined ? [R(px + bw * d.mark - 1, by - 3, 2, bt + 6, 'var(--on)', 1, { op: 0.45 })] : []),
    ]
  }
  return barBig(W, H, d)
}

/** The bar standing: label on top, the column split — the empty part, a gap of 4, the fill (round 16) — the reading under. */
function barCol(W: number, H: number, d: MetricData): TileNode[] {
  // 44 high: the label always keeps a line.
  const lab = tbOpt(4, 12, W - 8, 44, [{ txt: d.label, fs: 12.5, ...LB, lcMax: 2 }], { ta: 'center' })
  const y1 = 12 + lab.h + 8
  const vH = 20 * 1.15
  const by1 = H - 10 - (d.u ? 1 : 0) - vH - 8
  const bw = 22
  const bx = (W - bw) / 2
  const bh = by1 - y1
  const fh = bh * fill(d)
  const eh = bh - fh - 4
  const out: TileNode[] = [...lab.out]
  if (eh > 0) out.push(R(bx, y1, bw, eh, 'var(--track)', Math.min(11, eh / 2)))
  if (fh > 0) out.push(R(bx, by1 - fh, bw, fh, barC(d), Math.min(11, fh / 2)))
  if (d.mark !== undefined) out.push(R(bx - 2, y1 + bh * (1 - d.mark) - 1, bw + 4, 2, 'var(--on)', 1, { op: 0.45 }))
  // The unit right after the number while both fit, else the number alone.
  const uw0 = d.u ? tw(d.u, 11) + 3 : 0
  let vf = 20
  while (vf > 11 && tw(d.val, vf, true) + uw0 > W - 6) vf -= 0.5
  if (tw(d.val, vf, true) + uw0 <= W - 6)
    out.push(...numU(2, by1 + 8 + vH, W - 4, d.val, d.u, vf, { al: 'center', umax: 11, c: valC(d) }).out)
  else
    out.push(
      T(2, by1 + 8, W - 4, vH, d.val, {
        mono: true,
        fs: vf,
        fw: 700,
        ta: 'center',
        c: valC(d),
        big: true,
        tight: true,
      }),
    )
  return out
}

/** 2×2 and up: label and reading (side by side, or stacked when narrow), the thick split bar, its note. */
function barBig(W: number, H: number, d: MetricData): TileNode[] {
  const px = 18
  const vc = valC(d)
  const f = fill(d)
  const g = Math.max(1, Math.min(W / 164, H / 164))
  const lw = tw(d.label, 17) + 8
  const uu = d.u.trim().length > 3 ? '' : d.u
  const vch = chw(d.val, uu, 0.55)
  const inl = Math.floor((W - 2 * px - lw - 8) / vch)
  const stack = inl < 30
  const fs0 = Math.max(
    11,
    stack ? Math.max(22, Math.min(40 * g, Math.floor((W - 2 * px) / vch))) : Math.min(40 * g, inl),
  )
  const fs = Math.min(fs0, Math.max(11, (H - 12 - 26 - (stack ? 17 * 1.2 + 4 : 0)) / 1.15))
  const hh = stack ? 17 * 1.2 + 4 + fs * 1.15 : Math.max(17 * 1.2, fs * 1.15)
  const sub0 = subTxt(d)
  const sub = hh + 26 + 13 * 1.3 + 10 <= H - 8 ? sub0 : ''
  const subH = sub ? 13 * 1.3 + 10 : 0
  const y0 = Math.max(6, (H - (hh + 10 + 16 + subH)) / 2)
  const bw = W - 2 * px
  const n = numU(px, y0 + hh, bw, d.val, uu, fs, { al: 'right', umax: 40 * 0.55, c: vc })
  const out: TileNode[] = stack
    ? [T(px, y0, bw, 17 * 1.2, d.label, { fs: 17, ...LB }), ...n.out]
    : [T(px, y0 + hh - 17 * 1.2 - fs * 0.05, bw - n.w - 8, 17 * 1.2, d.label, { fs: 17, ...LB }), ...n.out]
  const by = y0 + hh + 10
  const fw = Math.max(0, bw * f - 1.5)
  out.push(
    R(px, by, fw, 16, barC(d), [8, 3, 3, 8]),
    R(px + fw + 3, by, Math.max(0, bw - fw - 3), 16, 'var(--track)', [3, 8, 8, 3]),
  )
  if (d.mark !== undefined) out.push(R(px + bw * d.mark - 1.5, by - 4, 3, 24, 'var(--on-var)', 2, { op: 0.7 }))
  if (sub) out.push(T(px, by + 16 + 10, bw, 13 * 1.3, sub, { fs: 13, fw: 500, c: 'var(--on-var)' }))
  return out
}

/** A dashed line from x0 to x1 at y. */
const dash = (x0: number, x1: number, y: number, on = 3, off = 4) => {
  let p = ''
  for (let x = x0; x < x1; x += on + off)
    p += `M${x.toFixed(1)} ${y.toFixed(1)} L${Math.min(x1, x + on).toFixed(1)} ${y.toFixed(1)} `
  return p
}

/** Graph: a column (label, number, unit, the line between two rules) · label · value over the axes, the budget line, avg / max. */
export function graphB(W: number, H: number, d: MetricData): TileNode[] {
  const u = d.u
  const vfs = Math.max(14, Math.min(24, (H - 40) / 3))
  if (W < 100 || (W < 150 && H >= 1.6 * W)) {
    const p = 6
    const lab = tbOpt(p, 8, W - 2 * p, 34, [{ txt: d.label, fs: 13.5, ...LB, lcMax: 2 }], { ta: 'center' })
    const y1 = 8 + lab.h + 4
    const fs = Math.min(20, fitV(d.val, '', W - 12, 20, 11))
    const out: TileNode[] = [...lab.out]
    out.push(
      T(p, y1, W - 2 * p, fs * 1.15, d.val, {
        mono: true,
        fs,
        fw: 700,
        ta: 'center',
        c: valC(d),
        big: true,
        tight: true,
        ls: -0.06,
      }),
    )
    if (u) out.push(T(p, y1 + fs * 1.15 + 2, W - 2 * p, 12 * 1.2, u, { fs: 12, c: 'var(--on-var)', ta: 'center' }))
    const gy = y1 + fs * 1.15 + (u ? 18 : 4) + 6
    if (H - 10 - gy >= 24)
      out.push(
        P(`M${p} ${gy} L${W - p} ${gy} M${p} ${H - 10} L${W - p} ${H - 10}`, 'var(--outline)', 1),
        ...line(p, gy, W - 2 * p, H - 10 - gy, d),
      )
    return out
  }
  const px = 16
  const py = H < 100 ? 8 : 12
  const n = numU(px, py + vfs * 1.15, W - 2 * px, d.val, u, vfs, { al: 'right', umax: 12, ur: 0.5, ug: 4, c: valC(d) })
  const out: TileNode[] = [
    ...n.out,
    T(px, py + vfs * 1.15 - 15 * 1.2 - 1, W - 2 * px - n.w - 8, 15 * 1.2, d.label, { fs: 15, ...LB }),
  ]
  const ft = H >= 100 ? 12 * 1.2 : 0
  const gy0 = py + vfs * 1.15 + 8
  const gy1 = H - py - ft - (ft ? 6 : 0)
  const ax = H >= 100 && d.axis ? 26 : 0
  const gx = px + ax
  if (ax && d.axis) {
    const axT = { mono: true, fs: 11, c: 'var(--on-var)' } as const
    out.push(T(px - 2, gy0 - 7, ax - 2, 14, d.axis[0], axT), T(px - 2, gy1 - 7, ax - 2, 14, d.axis[1], axT))
  }
  out.push(P(`M${gx} ${gy0} L${W - px} ${gy0} M${gx} ${gy1} L${W - px} ${gy1}`, 'var(--outline)', 1))
  if (d.warnAt !== undefined) {
    // The budget (frame time): dashed --warn across the plot, its value on the axis when there is room.
    const by = gy1 - (gy1 - gy0) * d.warnAt
    out.push(P(dash(gx, W - px, by), 'var(--warn)', 1))
    if (ax && d.warnTxt && by - gy0 > 14 && gy1 - by > 14)
      out.push(T(px - 2, by - 7, ax + 4, 14, d.warnTxt, { mono: true, fs: 11, fw: 700, c: 'var(--warn)' }))
  }
  out.push(...line(gx, gy0 + 2, W - px - gx, gy1 - gy0 - 4, d))
  if (ft) {
    const m = subTxt(d)
    const mw = tw(m, 12, true) + 4
    const ftT = { mono: true, fs: 12, c: 'var(--on-var)' } as const
    if (d.avg) out.push(T(px, H - py - ft, W - 2 * px - mw - 8, ft, txt().avg(d.avg), ftT))
    if (m) out.push(T(W - px - mw, H - py - ft, mw, ft, m, { ...ftT, ta: 'right' }))
  }
  return out
}
