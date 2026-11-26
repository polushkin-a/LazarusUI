/**
 * Tile sizing engine — the node model (canon `v2/Block - Tile Sizing`, `tile-sizing.js`; Lazarus
 * docs/design/TILE_SIZING.md §2 «Движок»). A layout is drawn 1:1 for a design box and returns absolute nodes in design
 * units: a plate, a text, an icon or an SVG path. Colours are theme tokens written `var(--token)` (the renderer resolves
 * them), plain colours or gradients. One node maps to one RN View / Text / Icon / Path.
 */

export type Paint = string

interface Base {
  x: number
  y: number
  w: number
  h: number
  op: number
  /** A touch zone the renderer wires: `tap:<id>` or `fader:<id>` (the node's box is the zone). */
  hit?: string
}
export interface RectNode extends Base {
  k: 'r'
  bg: Paint
  /** One radius, or [top-left, top-right, bottom-right, bottom-left]. */
  rad: number | [number, number, number, number]
  /** CSS box-shadow (rings), may hold `var(--token)`. */
  sh?: string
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
  /** Lines before the ellipsis. */
  lc: number
  /** Letter spacing, em. */
  ls: number
  lh: number
}
export interface IconNode extends Base {
  k: 'i'
  g: string
  c: Paint
}
/** A stroked, unfilled path. */
export interface PathNode extends Base {
  k: 'p'
  d: string
  st: Paint
  sw: number
}
export type TileNode = RectNode | TextNode | IconNode | PathNode

export const R = (
  x: number,
  y: number,
  w: number,
  h: number,
  bg: Paint,
  rad: RectNode['rad'] = 0,
  o: { sh?: string; op?: number; hit?: string } = {},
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
}
export const T = (x: number, y: number, w: number, h: number, txt: string | number, o: TextOpts = {}): TextNode => ({
  k: 't',
  x,
  y,
  w,
  h,
  txt: String(txt),
  fs: o.fs ?? 14,
  fw: o.fw ?? 600,
  c: o.c ?? 'var(--on)',
  mono: !!o.mono,
  ai: o.ai ?? 'center',
  ta: o.ta ?? 'left',
  lc: o.lc ?? 1,
  ls: o.ls ?? (o.mono ? -0.05 : -0.01),
  lh: o.lh ?? 1.1,
  op: o.op ?? 1,
})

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

/** A text's width estimate: 0.6 em a character. */
export const textW = (s: string, fs: number) => s.length * fs * 0.6

/**
 * A name that fits `w` in `lines` lines, whole: the full name, then without its first word (the brand), then the
 * last two words, then the first word — never broken inside a word. Nothing fits → its initials.
 */
export function fitName(s: string, w: number, lines = 1, fs = 14): string {
  const words = s.split(' ')
  const ok = (x: string) => textW(x, fs) <= w * lines * 0.92 && !x.split(' ').some((y) => textW(y, fs) > w)
  for (const c of [s, words.slice(1).join(' '), words.slice(-2).join(' '), words[0]]) if (c && ok(c)) return c
  return words
    .map((y) => y[0])
    .join('')
    .toUpperCase()
    .slice(0, 3)
}

/** A label that fits, else its short form, else a tiny one. */
export interface Labelled {
  label: string
  short: string
  tiny?: string
}
const fitsIn = (s: string, w: number, fs: number, lines: number) =>
  textW(s, fs) <= w * lines && !s.split(' ').some((x) => textW(x, fs) > w)
export function fitLabel(d: Labelled, w: number, fs = 14, lines = 1): string {
  if (fitsIn(d.label, w, fs, lines)) return d.label
  if (fitsIn(d.short, w, fs, lines)) return d.short
  return d.tiny ?? d.short.slice(0, 3)
}

/** Windows "Role (Device)" names: the device in brackets is the title (numeric prefix dropped), the role the subtitle. */
export function shortName(n: string): { title: string; sub: string } {
  const strip = (s: string) => s.replace(/^\d+\s*-\s*/, '').trim()
  const m = n.match(/^(.*?)\s*\((.*)\)\s*$/)
  return m ? { title: strip(m[2]), sub: strip(m[1]) } : { title: strip(n), sub: '' }
}
