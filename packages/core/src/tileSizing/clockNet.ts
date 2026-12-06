// Clock and network traffic on the sizing engine (canon round 15 `clockB` / `netB`), real px, every shape.
import { each, type Kind } from './kind'
import { I, P, R, T, type TileNode, tw } from './nodes'
import { spark } from './parts'

const SHAPES = [
  'square:52:52',
  'square:114:114',
  'square:176:176',
  'wide:114:52',
  'wide:176:114',
  'wide:238:114',
  'strip:176:52',
  'strip:238:52',
  'tall:52:114',
  'tall:114:176',
  'tall:114:238',
  'column:52:176',
]
const VAR = 'var(--on-var)'

export interface ClockData {
  /** "21:41". */
  time: string
  /** 12-hour marker drawn small after the time; none in 24-hour mode. */
  ampm?: string
  date?: string
  /** A face instead of the digits: hours 0–23, minutes, seconds (a second hand). */
  analog?: { h: number; m: number; s?: number }
}

/** The time fitted to the tile (hours over minutes on a column), the date under it from 100 tall or 200 wide (only
 * its last part when the whole is too long); or an analog face. */
function clockB(W: number, H: number, d: ClockData): TileNode[] {
  const dt = !d.date || (H < 100 && W < 200) ? '' : tw(d.date, 12) * 1.15 <= W - 8 ? d.date : d.date.split(', ').pop()
  const dh = dt ? 18.4 : 0
  const out: TileNode[] = []
  const date = (y: number) => {
    if (dt) out.push(T(4, y, W - 8, 14.4, dt, { fs: 12, c: VAR, ta: 'center' }))
  }
  if (d.analog) {
    const z = Math.max(24, Math.min(W, H - dh) - 16)
    const r = z / 2
    const cx = W / 2
    const y0 = (H - z - dh) / 2
    const cy = y0 + r
    const { h, m, s } = d.analog
    const ln = (t: number, l0: number, l1: number) => {
      const a = t * 2 * Math.PI
      const f = (l: number) => `${(cx + Math.sin(a) * l).toFixed(1)} ${(cy - Math.cos(a) * l).toFixed(1)}`
      return `M${f(l0)} L${f(l1)}`
    }
    out.push(R(cx - r, cy - r, z, z, 'var(--s2)', r))
    for (let i = 0; i < 12; i++) {
      const q = i % 3 === 0
      out.push(P(ln(i / 12, r * (q ? 0.72 : 0.8), r * 0.88), q ? 'var(--on)' : VAR, z * (q ? 0.03 : 0.016)))
    }
    out.push(
      P(ln(((h % 12) + m / 60) / 12, 0, r * 0.48), 'var(--on)', z * 0.05),
      P(ln((m + (s ?? 0) / 60) / 60, 0, r * 0.7), 'var(--on)', z * 0.034),
    )
    if (s !== undefined) out.push(P(ln(s / 60, -r * 0.12, r * 0.76), 'var(--primary)', z * 0.016))
    date(y0 + z + 4)
    return out
  }
  const lines = H >= 1.6 * W ? d.time.split(':') : [d.time]
  // A one-digit hour ("9:41") is sized as two, so the type doesn't jump at 10:00; AM / PM counts 1.2 characters.
  const ch = Math.max(...lines.map((l) => (l.includes(':') ? Math.max(5, l.length) : l.length))) + (d.ampm ? 1.2 : 0)
  const fs = Math.round(Math.max(14, Math.min((W - 16) / (ch * 0.56), (H - 16 - dh) / (lines.length * 1.09)) * 0.9))
  const th = lines.length * fs * 1.02
  const y0 = (H - th - dh) / 2
  // AM / PM after the last line, the pair centred together.
  const am = d.ampm ? ` ${d.ampm}` : ''
  const af = fs * 0.38
  const aw = am ? tw(am, af) : 0
  out.push(
    T(4 - aw / 2, y0, W - 8, th, lines.join('\n'), {
      mono: true,
      fs,
      fw: 700,
      ta: 'center',
      ls: -0.07,
      lc: lines.length,
      lh: 1.02,
      big: true,
      fit: false,
    }),
  )
  if (am) {
    const lw = tw(lines[lines.length - 1], fs, true) * 0.93
    out.push(
      T(W / 2 + (lw - aw) / 2, y0 + th - fs * 1.02, aw + 2, fs * 0.95, am, {
        fs: af,
        c: VAR,
        ai: 'flex-end',
        fit: false,
      }),
    )
  }
  date(y0 + th + 4)
  return out
}

export const CLOCK: Kind<ClockData> = {
  name: 'Clock',
  grow: 'stretch',
  d: { time: '21:41', date: 'Thu, 4 Dec' },
  layouts: each('clock', SHAPES),
  real: (W, H, d) => clockB(W, H, d),
}

export interface NetData {
  label: string
  /** The readings, already in their units ("12.4" MB/s). */
  down: string
  du: string
  up: string
  uu: string
  /** The recent histories, 0–1 on one scale; drawn as lines over the bottom of a big tile from 230 tall. */
  hd?: number[]
  hu?: number[]
  /** The widest reading the tile has shown, characters: the type keeps its size when a value gains a digit. */
  wide?: number
}

/** The label, then ↓ download (--primary) and ↑ upload (--tertiary), each arrow · value · unit. 1-wide stacks small
 * and centred (the unit takes the label's place); N×1 right-aligns the rows under the label (under 70 tall the label
 * goes beside them, or leaves); 2×2 up draws them big at the foot, with both histories from 230 tall. */
function netB(W: number, H: number, d: NetData): TileNode[] {
  const nar = W < 100
  const big = !nar && H >= 100
  const flat = !nar && !big && H < 70
  const pad = nar ? (W < 60 ? 4 : 8) : big ? 16 : 12
  const padV = big ? 12 : flat ? 4 : 8
  const lfs = nar ? 12 : big ? 14 : 13
  const ar = nar ? (W < 60 ? 10 : 13) : big ? 26 : 16
  const out: TileNode[] = []
  const em =
    Math.max(d.down.length, d.up.length, d.wide ?? 0) * 0.6 +
    (nar ? 0 : Math.max(d.du.length, d.uu.length) * 0.36) +
    0.3
  const lh = lfs * 1.25
  const hist = !!(d.hd && d.hu && d.hd.length > 1 && d.hu.length > 1)
  const gH = hist && big && H >= 230 ? Math.max(0, Math.min(H * 0.4, H - 2 * padV - lh - 10 - 2.2 * 40)) : 0
  const lw0 = Math.min(W * 0.4, tw(d.label, lfs) + 4)
  // No room beside the rows: the label leaves.
  const lw = flat && W - 2 * pad - ar - 4 - em * 11 >= lw0 + 8 ? lw0 : 0
  const fs = Math.max(
    11,
    Math.floor(
      Math.min(
        nar ? 16 : big ? Math.max(40, Math.min(64, W * 0.16)) : 22,
        (W - 2 * pad - ar - 4 - (lw ? lw + 8 : 0)) / em,
        (H - 2 * padV - (flat ? 0 : lh + 6) - (gH ? gH + 10 : 0)) / 2.2,
      ),
    ),
  )
  const rh = fs * 1.1
  const g = big ? 6 : 1
  const row = (y: number, v: string, u: string, dn: boolean) => {
    const vw = tw(v, fs, true) + fs * 0.1
    const uw = nar ? 0 : tw(` ${u}`, fs * 0.6) + 2
    const az = Math.min(ar, fs + 3)
    const tot = az + 4 + vw + uw
    const x0 = nar ? (W - tot) / 2 : big ? pad : W - pad - tot
    return [
      I(x0, y + (rh - az) / 2, az, dn ? 'arrow_downward' : 'arrow_upward', dn ? 'var(--primary)' : 'var(--tertiary)'),
      T(x0 + az + 4, y, vw, rh, v, { mono: true, fs, fw: 700, ls: -0.05, big: true, fit: false }),
      ...(uw
        ? [
            // Its box runs to the tile's edge (the canon's ended at the estimate): the unit never clips.
            T(x0 + az + 4 + vw, y + rh - fs * 0.75 - 1, W - 2 - (x0 + az + 4 + vw), fs * 0.75, ` ${u}`, {
              fs: fs * 0.6,
              fw: 600,
              c: VAR,
              fit: false,
            }),
          ]
        : []),
    ]
  }
  if (flat) {
    if (lw) out.push(T(pad, 0, lw, H, d.label, { fs: lfs, fw: 600 }))
  } else
    out.push(
      T(pad, padV, W - 2 * pad, lh, nar ? d.du : d.label, {
        fs: lfs,
        fw: big ? 700 : 600,
        ta: nar ? 'center' : 'left',
        c: nar ? VAR : 'var(--on)',
      }),
    )
  const top = flat ? 0 : padV + lh + 4
  const blk = 2 * rh + g
  const y0 = big ? H - padV - (gH ? gH + 10 : 0) - blk : flat ? (H - blk) / 2 : top + (H - padV - top - blk) / 2
  out.push(...row(y0, d.down, d.du, true), ...row(y0 + rh + g, d.up, d.uu, false))
  if (gH && d.hd && d.hu) {
    const gy = H - padV - gH
    out.push(
      P(spark(pad, gy, W - 2 * pad, gH, d.hd), 'var(--primary)', 2.5),
      P(spark(pad, gy, W - 2 * pad, gH, d.hu), 'var(--tertiary)', 2),
    )
  }
  return out
}

export const NET: Kind<NetData> = {
  name: 'Network',
  grow: 'stretch',
  d: {
    label: 'Network',
    down: '12.4',
    du: 'MB/s',
    up: '0.8',
    uu: 'MB/s',
    hd: [0.2, 0.35, 0.3, 0.6, 0.8, 0.55, 0.7, 0.9, 0.65, 0.5, 0.75, 0.6],
    hu: [0.05, 0.1, 0.08, 0.12, 0.2, 0.1, 0.15, 0.1, 0.18, 0.12, 0.1, 0.14],
  },
  layouts: each('net', SHAPES),
  real: (W, H, d) => netB(W, H, d),
}
