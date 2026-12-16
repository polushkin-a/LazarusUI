/**
 * Tile sizing engine — the node model and text fitting (canon `v2/tile-sizing.js`, round 11). A layout is drawn 1:1
 * for a design box and returns absolute nodes in design units: a plate, a text, an icon or an SVG path. Colours are theme tokens written `var(--token)` (the renderer resolves
 * them), plain colours or gradients. One node maps to one RN View / Text / Icon / Path.
 */

import type { GroupNode } from './flow'

export type Paint = string

interface Base {
  x: number
  y: number
  w: number
  h: number
  op: number
  /** A touch zone the renderer wires: `tap:<id>` (a long press reports the same id as a hold) or `fader:<id>` (the
   * node's box is the zone). */
  hit?: string
  /** A fader zone's level, 0–1: what a screen reader reads and steps from. */
  av?: number
}
export interface RectNode extends Base {
  k: 'r'
  bg: Paint
  /** One radius, or [top-left, top-right, bottom-right, bottom-left]. */
  rad: number | [number, number, number, number]
  /** CSS box-shadow (rings), may hold `var(--token)`. */
  sh?: string
  /** A picture filling the plate (cover art; a URL / data URI), cropped to it, over `bg`. */
  img?: string
}
export interface TextNode extends Base {
  k: 't'
  txt: string
  fs: number
  fw: number
  c: Paint
  mono: boolean
  /** Vertical placement in the box. */
  ai: 'flex-start' | 'center' | 'flex-end'
  ta: 'left' | 'center' | 'right'
  /** Lines it wraps to. */
  lc: number
  /** Letter spacing, em. */
  ls: number
  lh: number
  /** Too long even at 11 px: one line, whole, scrolling (or cut with an ellipsis when the app's Scrolling text is off). */
  mq?: boolean
  /** Decoration (a glyph drawn as text): never rewrapped, never moved off a fader. */
  deco?: boolean
}
export interface IconNode extends Base {
  k: 'i'
  g: string
  c: Paint
  /** A picture (data / http URI) drawn instead of the glyph — a channel's own icon from its app. */
  src?: string
}
/** A stroked, unfilled path. */
export interface PathNode extends Base {
  k: 'p'
  d: string
  st: Paint
  sw: number
}
export type TileNode = RectNode | TextNode | IconNode | PathNode | GroupNode

// Real-size floors. While a layout builds, KK = 1/s, so a minimum in real px is KK × it in design units: a touch
// target 40, a fader 28 thick, type 11. Set only by `atScale` (frame.ts) around one synchronous build.
let KK = 1
// Real text (a kind's `realText`, or the round-12 route): measured sizes don't grow with s either, as T draws them.
let TXR = false
export function atScale<T>(s: number, build: () => T, realText = false): T {
  const k0 = KK
  const x0 = TXR
  KK = 1 / s
  TXR = realText
  try {
    return build()
  } finally {
    KK = k0
    TXR = x0
  }
}
/** 1 / s of the layout being built. */
export const kk = () => KK
/** A touch target, design units (≥ 40 real). */
export const TZ = () => Math.max(40, Math.ceil(40 * KK))
/** A fader's least thickness (≥ 28 real). */
export const minT = () => Math.max(24, 28 * KK)
/** A font size floored at 11 real. */
export const EF = (fs: number) => Math.max(TXR ? fs * Math.min(1, KK) : fs, 11 * KK)

export const R = (
  x: number,
  y: number,
  w: number,
  h: number,
  bg: Paint,
  rad: RectNode['rad'] = 0,
  o: { sh?: string; op?: number; hit?: string; img?: string; av?: number } = {},
): RectNode => ({
  k: 'r',
  x,
  y,
  w: Math.max(0, w),
  h: Math.max(0, h),
  bg,
  rad: typeof rad === 'number' ? Math.max(0, rad) : rad,
  op: o.op ?? 1,
  ...(o.sh ? { sh: o.sh } : {}),
  ...(o.hit ? { hit: o.hit } : {}),
  ...(o.av !== undefined ? { av: o.av } : {}),
  ...(o.img ? { img: o.img } : {}),
})

export interface TextOpts {
  fs?: number
  fw?: number
  c?: Paint
  mono?: boolean
  ai?: TextNode['ai']
  ta?: TextNode['ta']
  lc?: number
  ls?: number
  lh?: number
  op?: number
  /** The tile's reading (a metric's number): it grows with the tile; all other text keeps its layout size. */
  big?: boolean
  /** false: drawn at its size as is — no stepping down, no scrolling (a reading the builder already fitted). */
  fit?: boolean
  /** A one-line box of 1.15 × the size instead of 1.2 (big numbers set tight). */
  tight?: boolean
  /** Decoration drawn as text (see `TextNode.deco`). */
  deco?: boolean
}
/** The size text draws at, design units: never above its layout size in real px (`big` excepted), never below 11. */
const tfs = (fs: number, big?: boolean) => Math.max(big ? fs : Math.min(fs, fs * KK), 11 * KK)

/** A stricter one-line width estimate (round 15): 4 % spare, or the spaces at 0.58 em, whichever is wider. */
const wd = (l: string, f: number, mono: boolean) =>
  Math.max(tw(l, f, mono) * 1.04, tw(l, f, mono) + (mono ? 0 : (l.split(' ').length - 1) * 0.26 * f))

/**
 * A text box, whole (canon round 15): too long for it, the text steps down to 11 real; still too long, it stays whole
 * on one line and scrolls (`mq`). `\n` breaks lines. A one-line box grows to 1.2 × the size (1.15 tight, + 8 % for big
 * mono digits), about its centre.
 */
export function T(x: number, y: number, w: number, h0: number, txt: string | number, o: TextOpts = {}): TextNode {
  let s = String(txt)
  const mono = !!o.mono
  let lc = o.lc ?? 1
  let fs = tfs(o.fs ?? 14, o.big)
  let mq = false
  if (o.fit !== false && s && w <= 0) mq = true
  else if (o.fit !== false && s) {
    const ls = s.split('\n')
    const over = (f: number) =>
      ls.reduce(
        (t, l) => t + (lc === 1 && ls.length === 1 ? (wd(l, f, mono) > w + 0.5 ? 2 : 1) : nLines(l, w, f, mono)),
        0,
      ) > lc
    const f11 = EF(0)
    while (over(fs) && fs > f11 + 0.01) fs = Math.max(f11, fs - 0.5 * Math.min(1, KK))
    if (over(fs)) {
      mq = true
      lc = 1
      s = ls.join(' ')
    }
  }
  const need = lc === 1 ? fs * (o.tight ? 1.15 : 1.2) + (mono && fs >= 26 ? fs * 0.08 : 0) : 0
  const h = Math.max(h0, need)
  return {
    k: 't',
    x,
    y: y - (h - h0) / 2,
    w,
    h,
    txt: s,
    fs,
    fw: o.fw ?? 600,
    c: o.c ?? 'var(--on)',
    mono,
    ai: o.ai ?? 'center',
    ta: o.ta ?? 'left',
    lc,
    ls: o.ls ?? (mono ? -0.04 : -0.01),
    lh: o.lh ?? 1.15,
    op: o.op ?? 1,
    ...(mq ? { mq } : {}),
    ...(o.deco ? { deco: true } : {}),
  }
}

export const I = (x: number, y: number, size: number, g: string, c: Paint = 'var(--on)', op = 1): IconNode => ({
  k: 'i',
  x,
  y,
  w: size,
  h: size,
  g,
  c,
  op,
})

/** A path spans the whole design box; the renderer sizes it. */
export const P = (d: string, st: Paint, sw: number, op = 1): PathNode => ({
  k: 'p',
  x: 0,
  y: 0,
  w: 0,
  h: 0,
  d,
  st,
  sw,
  op,
})

// ---------- text estimate (a little wide for capitals) and wrap
const cwd = (ch: string, mono?: boolean) =>
  mono
    ? 0.6
    : /[%@&WM]/.test(ch)
      ? 1.1
      : /[A-Z0-9°]/.test(ch)
        ? 0.72
        : ch === ' '
          ? 0.32
          : /[.,:;·'!|il]/.test(ch)
            ? 0.34
            : /[mw]/.test(ch)
              ? 0.92
              : 0.6
/** A text's width estimate at `fs`. */
export const tw = (s: string, fs: number, mono?: boolean) => [...s].reduce((a, ch) => a + cwd(ch, mono), 0) * fs

/** Lines `s` takes at width `w`, broken between words only; 99 when a word alone is too wide. */
export function nLines(s: string, w: number, fs: number, mono?: boolean): number {
  let n = 1
  let cur = 0
  for (const x of s.split(' ')) {
    const xw = tw(x, fs, mono)
    if (xw > w + 0.5) return 99
    const add = cur ? tw(' ', fs) + xw : xw
    if (cur + add > w + 0.5) {
      n++
      cur = xw
    } else cur += add
  }
  return n
}

/** `s` fits w×h in ≤ `lc` lines at `fs` (as `T` draws it). */
export function fits(s: string, w: number, h: number, fs: number, lc = 1, mono?: boolean, lh = 1.15): boolean {
  const f = tfs(fs)
  const n = nLines(s, w, f, mono)
  return n <= lc && n * f * lh <= h + 0.5
}

/** The size (≤ fsMax, never below 14) and line count that fit; null if none. */
export function fitT(s: string, w: number, h: number, fsMax = 14, lcMax = 1, mono?: boolean) {
  for (let fs = fsMax; fs >= Math.min(fsMax, 14); fs -= 1)
    for (let lc = 1; lc <= lcMax; lc++) if (fits(s, w, h, fs, lc, mono)) return { fs, lc }
  return null
}

/** A box narrower than this (design units) gets no name: too little for even a scrolling one. */
const NAME_MIN = 24
/** A name is never shortened (user 2026-11-30): whole — `T` shrinks or scrolls it — or '' in a box too narrow. */
export const fitName = (s: string, w: number) => (w >= NAME_MIN ? s : '')

/** A tile's label. */
export interface Labelled {
  label: string
}
/** The label, whole, or '' in a box too narrow (see `fitName`). */
export const fitLab = (d: Labelled, w: number) => fitName(d.label, w)

/** Windows "Role (Device)" names: the device in brackets is the title (numeric prefix dropped), the role the subtitle. */
export function shortName(n: string): { title: string; sub: string } {
  const strip = (s: string) => s.replace(/^\d+\s*-\s*/, '').trim()
  const m = n.match(/^(.*?)\s*\((.*)\)\s*$/)
  return m ? { title: strip(m[2]), sub: strip(m[1]) } : { title: strip(n), sub: '' }
}
