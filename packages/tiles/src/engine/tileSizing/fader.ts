// The canon fader (Ref - Components §14, VolumeFader) as engine nodes, its icon/value labels and Wave Link level
// meters (canon `tile-sizing.js` round 11). Design units throughout.
import { EF, I, minT, R, T, type TileNode, TZ, tw } from './nodes'

/** A channel a fader shows. */
export interface Channel {
  name: string
  /** Glyph. */
  g: string
  /** Level 0–1 along the fader. */
  v: number
  val: string
  /** A shorter value (no unit) for tight boxes. */
  valS?: string
  muted?: boolean
  /** A display title (a Windows device), else `name`. */
  title?: string
  /** A 0–200 scale: the warn fill past 150 % and the 100 % detent. */
  s200?: boolean
  /** Level meters, 0–1, left / right (Wave Link). */
  lv?: [number, number]
  /** A finger is on it: the value gets the room before the icon, the handle thins. */
  drag?: boolean
  /** Its own picture (a Wave Link channel's app icon), drawn instead of the glyph. */
  src?: string
  /** The glyph when muted (default volume_off; a mic: mic_off). */
  gOff?: string
  /** Its own colour (a Wave Link channel, from its icon): the fill, chip and handle in this hue. */
  hue?: number
}

/** A fill-side paint: the theme's, or the channel's own hue (the renderer resolves `--hue-<h>-<part>` per theme). */
const tone = (part: 'primary' | 'on-primary' | 'pc' | 'on-pc' | 'hd', hue?: number) =>
  hue === undefined ? `var(--${part === 'hd' ? 'fader-hd' : part})` : `var(--hue-${Math.round(hue)}-${part})`

/** Halves stop GP short of an HD-wide handle that overhangs the track by OV on each side. */
const GP = 8
const HD = 6
const OV = 4

export interface FaderOpts {
  /** 'h' runs left → right; default upright (bottom → top). */
  dir?: 'h' | 'v'
  muted?: boolean
  s200?: boolean
  /** A centre detent without the 0–200 colours (balance). */
  detent?: boolean
  /** Fill colour override (balance: --tertiary). */
  fillC?: string
  /** Ranges along the fader kept clear of ticks (where the labels sit). */
  skip?: [number, number][]
  /** Touch zone: the fader's box becomes `fader:<hit>`. */
  hit: string
  /** Being dragged: a 4-wide handle. */
  drag?: boolean
  /** Its own colour (see `Channel.hue`). */
  hue?: number
}

/**
 * Two halves around a 6-wide handle (--fader-hd: light on dark, the slider's colour on light): the fill --primary (the
 * tile accent; --warn past 150 %, --crit at 0), the rest --track; outer radius half the thickness but at most 12 (fat
 * faders are squarer), inner 4; ticks every 12.5 %; a detent at 100 % on 0–200 scales.
 */
export function fader(x: number, y: number, w: number, h: number, v: number, o: FaderOpts): TileNode[] {
  const V = o.dir !== 'h'
  const t = V ? w : h
  const L = V ? h : w
  // Round 14: the outer radius .34 of the thickness, the inner .16 (3–8).
  const Rr = Math.min(t / 2, Math.round(t * 0.34))
  const ri = Math.min(Rr, Math.max(3, Math.min(8, Math.round(t * 0.16))))
  const m = !!o.muted
  const vv = Math.max(0, Math.min(1, v))
  const a = L * vv
  const fillC =
    o.fillC && !m && vv > 0
      ? o.fillC
      : m
        ? 'var(--s3)'
        : vv <= 0
          ? 'var(--crit)'
          : o.s200 && vv > 0.75
            ? 'var(--warn)'
            : tone('primary', o.hue)
  const trC = m ? 'var(--s2)' : 'var(--track)'
  const out: TileNode[] = []
  const seg = (p0: number, p1: number, c: string, sR: boolean, eR: boolean) => {
    if (p1 - p0 < 1) return
    const r0 = sR ? Rr : ri
    const r1 = eR ? Rr : ri
    out.push(V ? R(x, y + L - p1, t, p1 - p0, c, [r1, r1, r0, r0]) : R(x + p0, y, p1 - p0, t, c, [r0, r1, r1, r0]))
  }
  seg(0, a - GP - HD / 2, fillC, true, false)
  seg(a + GP + HD / 2, L, trC, false, true)
  const skip = o.skip ?? []
  const near = (p: number) =>
    Math.abs(p - a) < GP + HD / 2 + 3 || p < 8 || p > L - 8 || skip.some(([s0, s1]) => p > s0 - 4 && p < s1 + 4)
  const det = o.s200 || o.detent
  // Ticks across a fader ≥ 20 thick (a thinner one is too small for them).
  for (let k = 1; k < 8 && t >= 20; k++) {
    const p = (L * k) / 8
    if (near(p) || (det && k === 4)) continue
    const c = p < a ? tone('on-primary', o.hue) : 'var(--on-var)'
    out.push(
      V
        ? R(x + (t - 12) / 2, y + L - p - 1, 12, 2, c, 1, { op: 0.5 })
        : R(x + p - 1, y + (t - 12) / 2, 2, 12, c, 1, { op: 0.5 }),
    )
  }
  if (det && !near(L / 2)) {
    const dl = Math.min(24, t - 4)
    const c = L / 2 < a ? tone('on-primary', o.hue) : 'var(--on)'
    out.push(
      V
        ? R(x + (t - dl) / 2, y + L / 2 - 1.5, dl, 3, c, 1.5, { op: 0.8 })
        : R(x + L / 2 - 1.5, y + (t - dl) / 2, 3, dl, c, 1.5, { op: 0.8 }),
    )
  }
  // A fader in its own colour (the balance) has a handle in that colour too.
  const hc = m ? 'var(--on-var)' : vv <= 0 ? 'var(--crit)' : (o.fillC ?? tone('hd', o.hue))
  const hd = o.drag ? 4 : HD
  out.push(
    V
      ? R(x - OV, y + L - a - hd / 2, t + 2 * OV, hd, hc, hd / 2)
      : R(x + a - hd / 2, y - OV, hd, t + 2 * OV, hc, hd / 2),
  )
  out.push(R(x, y, w, h, 'transparent', 0, { hit: `fader:${o.hit}`, av: vv }))
  return out
}

export interface LabOpts extends FaderOpts {
  /** Icon size. */
  iz?: number
  /** Value font size. */
  vfs?: number
  /** false: no icon / no value inside the fader. */
  icon?: boolean
  val?: boolean
  /** The icon is the mute button: a ≥ 40-real zone `tap:<mute>` around it, on top of the fader's. */
  mute?: string
}
/** Which labels found room. */
export interface Shown {
  i: boolean
  v: boolean
}
type Item = { k: 'i'; len: number } | { k: 'v'; s: string; fs: number; len: number }

/**
 * The fader with its icon and value inside, never touching the handle: the icon prefers the fill side, the value the
 * track side; whatever has no room is left out (`shown` says what made it).
 */
export function faderLab(x: number, y: number, w: number, h: number, v: number, d: Channel, o: LabOpts) {
  const V = o.dir !== 'h'
  const t = V ? w : h
  const L = V ? h : w
  const a = L * Math.max(0, Math.min(1, v))
  const m = !!d.muted
  const iz = o.iz ?? 20
  const vfs = EF(o.vfs ?? 14)
  // The icon sits on its own round chip, as far from the fader's end as from its sides.
  const cz = Math.min(t - 8, iz + 12)
  const e = (t - cz) / 2
  const items: Item[] = []
  if (o.icon !== false) items.push({ k: 'i', len: cz })
  if (o.val !== false) {
    const vals = [d.val, d.valS].filter((s): s is string => !!s)
    const capMax = Math.max(a - GP - HD / 2 - 10, L - 10 - a - GP - HD / 2)
    const cands: Item[] = []
    for (const f2 of [...new Set([vfs, Math.min(vfs, EF(12))])])
      for (const s of vals) {
        const ww = tw(s, f2, true) + 4
        const len = V ? f2 * 1.3 : ww
        if (V ? ww <= t - 4 : f2 * 1.3 <= t) cands.push({ k: 'v', s, fs: f2, len })
      }
    const pick = cands.find((c) => c.len <= capMax) ?? cands[0]
    if (pick) items.push(pick)
  }
  const zA = [e, a - GP - HD / 2 - 5]
  const zB = [a + GP + HD / 2 + 5, L - e]
  const cap = (z: number[]) => z[1] - z[0]
  // [where the icon goes, where the value goes]. Room for only one: the icon at rest (it is the mute button), the value
  // while a finger drags.
  const valueOnly: ('A' | 'B' | null)[][] = [
    [null, 'B'],
    [null, 'A'],
  ]
  const iconOnly: ('A' | 'B' | null)[][] = [
    ['A', null],
    ['B', null],
  ]
  const plans: ('A' | 'B' | null)[][] = [
    ['A', 'B'],
    ['A', 'A'],
    ['B', 'B'],
    ['B', 'A'],
    ...(d.drag ? [...valueOnly, ...iconOnly] : [...iconOnly, ...valueOnly]),
  ]
  let best: { A: Item[]; B: Item[] } = { A: [], B: [] }
  for (const pl of plans) {
    const z: { A: Item[]; B: Item[] } = { A: [], B: [] }
    for (const it of items) {
      const zz = pl[it.k === 'i' ? 0 : 1]
      if (zz) z[zz].push(it)
    }
    // An empty side needs no room (the canon checked it too, so near either end everything vanished).
    const ok = (['A', 'B'] as const).every(
      (k) =>
        !z[k].length || z[k].reduce((s, it) => s + it.len, 0) + (z[k].length - 1) * 6 <= cap(k === 'A' ? zA : zB) + 0.5,
    )
    if (ok) {
      best = z
      break
    }
  }
  const out: TileNode[] = []
  const skip: [number, number][] = []
  let muteAt: number | null = null
  const col = (k: 'A' | 'B') => (m ? 'var(--on-var)' : k === 'A' ? tone('on-primary', d.hue) : 'var(--on)')
  const put = (it: Item, p: number, k: 'A' | 'B') => {
    skip.push([p, p + it.len])
    const c = col(k)
    if (it.k === 'i') {
      const g = m ? (d.gOff ?? 'volume_off') : d.g
      // On the fill: the container colour; on the rest: the tile surface.
      const [bg, ic] = m
        ? ['var(--s1)', 'var(--on-var)']
        : k === 'A'
          ? [tone('pc', d.hue), tone('on-pc', d.hue)]
          : ['var(--s1)', 'var(--on)']
      const [cx, cy] = V ? [x + e, y + L - p - cz] : [x + p, y + e]
      out.push(
        R(cx, cy, cz, cz, bg, cz / 2),
        pic(cx + (cz - iz) / 2, cy + (cz - iz) / 2, iz, g, ic, m ? undefined : d.src),
      )
      muteAt = p + cz / 2
    } else {
      const to = { mono: true, fs: it.fs, fw: 700, ta: 'center', c } as const
      out.push(V ? T(x, y + L - p - it.len, t, it.len, it.s, to) : T(x + p, y, it.len, t, it.s, to))
    }
  }
  let p = zA[0]
  for (const it of best.A) {
    put(it, p, 'A')
    p += it.len + 6
  }
  p = zB[1]
  for (const it of [...best.B].reverse()) {
    p -= it.len
    put(it, p, 'B')
    p -= 6
  }
  const f = fader(x, y, w, h, v, { ...o, muted: m, s200: d.s200, drag: d.drag, hue: d.hue, skip })
  if (o.mute && muteAt !== null) {
    // A thumb-sized zone centred on the icon, kept inside the fader.
    const z = Math.min(TZ(), t)
    const along = Math.min(TZ(), L)
    const c0 = Math.max(0, Math.min(L - along, muteAt - along / 2))
    out.push(
      V
        ? R(x + (t - z) / 2, y + L - c0 - along, z, along, 'transparent', 0, { hit: `tap:${o.mute}` })
        : R(x + c0, y + (t - z) / 2, along, z, 'transparent', 0, { hit: `tap:${o.mute}` }),
    )
  }
  const all = [...best.A, ...best.B]
  const shown: Shown = { i: all.some((i) => i.k === 'i'), v: all.some((i) => i.k === 'v') }
  return { nodes: [...f, ...out], shown }
}

/** A glyph, or the channel's own picture in its place. */
const pic = (x: number, y: number, z: number, g: string, c: string, src?: string): TileNode =>
  src ? { ...I(x, y, z, g, c), src } : I(x, y, z, g, c)

/** «Icons outside»: the channel's icon as a round mute button centred on (cx, cy), drawn `z` wide, its zone ≥ 40 real. */
export function iconOut(cx: number, cy: number, z: number, d: Channel, mute: string): TileNode[] {
  const Z = Math.max(z, TZ())
  return [
    R(cx - z / 2, cy - z / 2, z, z, d.muted ? 'var(--crit)' : 'var(--s2)', z / 2),
    pic(
      cx - 11,
      cy - 11,
      22,
      d.muted ? (d.gOff ?? 'volume_off') : d.g,
      d.muted ? 'var(--on-status)' : 'var(--on)',
      d.muted ? undefined : d.src,
    ),
    R(cx - Z / 2, cy - Z / 2, Z, Z, 'transparent', 0, { hit: `tap:${mute}` }),
  ]
}

// ---------- level meters: two 5-wide bars 2 apart, 5 from the fader; one bar (the louder side) when two would thin the
// fader below 28 real
const MT = { w: 5, g: 2, gap: 5 }
const TWO = 2 * MT.w + MT.g + MT.gap
const ONE = MT.w + MT.gap
const mtone = (v: number) => (v > 0.88 ? 'var(--crit)' : v > 0.7 ? 'var(--warn)' : 'var(--ok)')

function meters(
  x: number,
  y: number,
  len: number,
  V: boolean,
  lv: [number, number],
  o: { one: boolean; muted?: boolean },
) {
  const out: TileNode[] = []
  const vals = o.one ? [Math.max(lv[0], lv[1])] : lv
  const op = o.muted ? 0.35 : 1
  vals.forEach((v, k) => {
    const off = k * (MT.w + MT.g)
    const f = Math.max(0, Math.min(1, v))
    if (V) {
      out.push(R(x + off, y, MT.w, len, 'var(--track)', MT.w / 2, { op }))
      if (f > 0.01) out.push(R(x + off, y + len * (1 - f), MT.w, len * f, mtone(f), MT.w / 2, { op }))
    } else {
      out.push(R(x, y + off, len, MT.w, 'var(--track)', MT.w / 2, { op }))
      if (f > 0.01) out.push(R(x, y + off, len * f, MT.w, mtone(f), MT.w / 2, { op }))
    }
  })
  return out
}
/** Room the meters take across a fader `cross` thick: two bars, one, or none. */
export const metSpace = (cross: number, met?: boolean) =>
  !met ? 0 : cross - TWO >= minT() ? TWO : cross - ONE >= minT() ? ONE : 0
/** What one meter bar costs a column, over the bare fader. */
export const METER_ONE = ONE

export interface FmOpts extends LabOpts {
  /** Draw the meters when the channel has levels. */
  met?: boolean
}
/** A labelled fader with its level meters beside it when there's room. */
export function fm(x: number, y: number, w: number, h: number, v: number, d: Channel, o: FmOpts) {
  const V = o.dir !== 'h'
  const lv = o.met ? d.lv : undefined
  const ms = lv ? metSpace(V ? w : h, true) : 0
  const lab = (X: number, Y: number, W1: number, H1: number) => faderLab(X, Y, W1, H1, v, d, o)
  if (!ms || !lv) return lab(x, y, w, h)
  const one = ms < TWO
  if (V) {
    const f = lab(x, y, w - ms, h)
    return {
      nodes: [...f.nodes, ...meters(x + w - ms + MT.gap, y, h, true, lv, { one, muted: d.muted })],
      shown: f.shown,
    }
  }
  const f = lab(x, y, w, h - ms)
  return {
    nodes: [...f.nodes, ...meters(x, y + h - ms + MT.gap, w, false, lv, { one, muted: d.muted })],
    shown: f.shown,
  }
}
