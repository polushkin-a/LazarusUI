// The Wave Link fader — canon "Block - Wave Link Tiles" §00 (tiles.js `LZT.wave.FD`). The Discord mixer sheet's fader
// (two halves with a gap around a thin handle) extended with step ticks, a value chip, a catch halo, a mute badge, a
// Mic/PC balance mode and level meters. Pure geometry in % along the axis and px across it: the renderer measures
// its length and places everything from this.
import { clamp } from '@lazarus-ui/core'
import { txt } from './text'

/** A theme colour token the fader paints with. */
export type FdTok = 'primary' | 'tertiary' | 'onVar' | 'on' | 'onPrimary' | 'tc' | 'track' | 'ok' | 'warn' | 'crit'

export interface FaderIn {
  /** Level 0…100 (ignored in balance mode). */
  v?: number
  /** Balance −100 (all mic) … +100 (all PC); set → balance mode, filled from the centre. */
  bal?: number
  dir: 'v' | 'h'
  /** Thickness across the axis, px: 64 in the sheet, 36–44 in columns, 22–30 on thin tiles. */
  th: number
  step?: number
  muted?: boolean
  /** Which ticks: every step (or 10 for 1–2 % steps), every 25, or none. Default: all from 40 px thick. */
  ticks?: 'all' | 'major' | 'none'
  /** 1 = the handle just caught a step, 2 = it caught 0 / 100 (wider halo). */
  catch?: number
  /** Show the value chip (while dragging). */
  chip?: boolean
  /** Show dB, not %: the gain at 100 (the Wave mic's +75 dB). */
  db?: number
  /** The crit mute badge riding the handle (default on when muted). */
  badge?: boolean
  /** The badge glyph. */
  mg?: string
  /** L + R level meters, 0…100. */
  meter?: [number, number] | null
}

export interface FdTick {
  /** Position along the axis, %. */
  q: number
  /** Length across, px. */
  len: number
  /** Nudge along the axis, px (the tall tick at 100 sits inside the end). */
  off: number
  tone: FdTok
  op: number
}
export interface FdSeg {
  /** From/to along the axis: a % plus a px offset. */
  a: number
  aPx: number
  b: number
  bPx: number
  tone: FdTok
  /** Radius at the start and end of the segment. */
  ra: number
  rb: number
}
export interface FaderVM {
  dir: 'v' | 'h'
  th: number
  /** Handle position along the axis, %. */
  p: number
  /** The value the fader stands for (level, or balance −100…100). */
  value: number
  bal: boolean
  segs: FdSeg[]
  ticks: FdTick[]
  /** Handle: its width along the axis and how far it overhangs the track across it. */
  hw: number
  ov: number
  handle: FdTok
  /** The --pc halo around a handle that caught a step, px (0 = none). */
  halo: number
  /** Whole fader opacity (muted dims). */
  op: number
  badge: { size: number; glyph: string; fs: number } | null
  chip: { text: string; small: boolean } | null
  meters: { level: number; tone: FdTok; op: number }[]
}

/** A 0…100 gain as dB when `db` (the gain at 100) is known: "+39 dB"; else "52 %". */
export const gainText = (v: number, db?: number) => (db ? txt().dbPlus(Math.round((v * db) / 100)) : txt().pct(v))

/** Where the handle sits (%), from a level or a balance. */
const posOf = (o: FaderIn) => (o.bal !== undefined ? 50 + o.bal / 2 : clamp(o.v ?? 0, 0, 100))

/** The fader's picture for one value and state. */
export function fader(o: FaderIn): FaderVM {
  const th = o.th
  const bal = o.bal !== undefined
  const st = o.step || 5
  const p = posOf(o)
  const G = th >= 48 ? 8 : th >= 28 ? 6 : 4
  const R = Math.round(th * 0.34)
  const r = clamp(Math.round(th * 0.16), 3, 8)
  const fill: FdTok = o.muted ? 'onVar' : bal ? 'tertiary' : 'primary'
  const seg = (a: number, aPx: number, b: number, bPx: number, tone: FdTok, ra: number, rb: number): FdSeg => ({
    a,
    aPx,
    b,
    bPx,
    tone,
    ra,
    rb,
  })
  const segs: FdSeg[] = bal
    ? [seg(0, 0, p, -G, 'track', R, r), seg(p, G, 100, 0, 'track', r, R)]
    : [seg(0, 0, p, -G, fill, R, r), seg(p, G, 100, 0, 'track', r, R)]
  if (bal && p > 50) segs.push(seg(50, 0, p, -G, fill, 3, r))
  if (bal && p < 50) segs.push(seg(p, G, 50, 0, fill, r, 3))

  const mode = o.ticks ?? (th >= 40 ? 'all' : 'major')
  const ticks: FdTick[] = []
  if (mode !== 'none') {
    // 1 and 2 % steps are too dense to draw: they're felt, and minor ticks fall back to every 10.
    const by = mode === 'all' ? (st >= 5 ? st : 10) : 25
    for (let q = by; q <= 100; q += by) {
      if (Math.abs(q - p) < 3.5) continue // never under the handle
      const tall = bal ? q === 50 : q === 100
      const major = q % 25 === 0
      const len = Math.max(2, Math.round(th * (tall ? 0.5 : major ? 0.3 : 0.16)))
      const onFill = bal ? (p > 50 ? q > 50 && q < p : q < 50 && q > p) : q < p
      ticks.push({
        q,
        len,
        off: q === 100 ? -Math.round(th * 0.32) : 0,
        tone: onFill ? (bal ? 'tc' : 'onPrimary') : 'onVar',
        // (the tall tick — 100, or the balance centre — is never on the fill)
        op: onFill ? 0.6 : tall ? 0.9 : major ? 0.55 : 0.35,
      })
    }
  }

  const big = th >= 40
  const small = !big
  const value = bal ? (o.bal as number) : p
  const balText = (b: number) => (b === 0 ? txt().balCentre : b < 0 ? txt().balMic(-b) : txt().balPc(b))
  const text = bal
    ? balText(value)
    : o.db
      ? gainText(p, o.db)
      : o.muted
        ? small
          ? o.dir === 'v'
            ? String(p)
            : txt().pctMuted(p)
          : txt().pctStillMuted(p)
        : small && o.dir === 'v'
          ? String(p)
          : txt().pct(p)
  const bz = clamp(Math.round(th * 0.7), 18, 28)
  return {
    dir: o.dir,
    th,
    p,
    value,
    bal,
    segs,
    ticks,
    hw: o.catch ? (big ? 10 : 8) : big ? 6 : 4,
    ov: big ? 4 : 3,
    handle: o.muted ? 'onVar' : 'on',
    halo: o.catch ? (o.catch > 1 ? 6 : 4) : 0,
    op: o.muted ? 0.5 : 1,
    badge: o.muted && o.badge !== false ? { size: bz, glyph: o.mg ?? 'volume_off', fs: Math.round(bz * 0.62) } : null,
    chip: o.chip ? { text, small } : null,
    meters: (o.meter ?? []).map((m) => {
      const level = Math.max(0, m)
      return { level, tone: level > 88 ? 'crit' : level > 70 ? 'warn' : 'ok', op: o.muted ? 0.45 : 1 }
    }),
  }
}

/** A touch at `frac` (0…1 along the axis, from the start) → the value it sets, snapped to `step`. Balance snaps to the
 * centre within one step. */
export function faderValueAt(frac: number, o: { bal?: boolean; step?: number }): number {
  const st = o.step || 5
  const f = clamp(frac, 0, 1)
  // a step can be fractional (1 dB of a +75 dB gain = 4/3 %); rounding keeps 75 × 4/3 at exactly 100
  if (!o.bal) return clamp(Math.round(Math.round((f * 100) / st) * st * 1e6) / 1e6, 0, 100)
  const v = Math.round((f * 200 - 100) / st) * st
  return Math.abs(v) <= st ? 0 : clamp(v, -100, 100)
}

/** The feedback for moving from `prev` to `next`: 0 none, 1 a step (light haptic + click), 2 an end (strong). */
export function faderStep(prev: number, next: number, bal?: boolean): 0 | 1 | 2 {
  if (prev === next) return 0
  const end = bal ? next === 0 || Math.abs(next) === 100 : next === 0 || next === 100
  return end ? 2 : 1
}
