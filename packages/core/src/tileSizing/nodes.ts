/**
 * Tile sizing engine — the node model and text fitting (canon `v2/tile-sizing.js`, round 11; Lazarus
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
  /** A touch zone the renderer wires: `tap:<id>` (a long press reports the same id as a hold) or `fader:<id>` (the
   * node's box is the zone). */
  hit?: string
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
export type TileNode = RectNode | TextNode | IconNode | PathNode

// Real-size floors. While a layout builds, KK = 1/s, so a minimum in real px is KK × it in design units: a touch
// target 40, a fader 28 thick, type 11. Set only by `atScale` (frame.ts) around one synchronous build.
let KK = 1
export function atScale<T>(s: number, build: () => T): T {
  const k0 = KK
  KK = 1 / s
  try {
    return build()
  } finally {
    KK = k0
  }
}
/** 1 / s of the layout being built. */
export const kk = () => KK
/** A touch target, design units (≥ 40 real). */
export const TZ = () => Math.max(40, Math.ceil(40 * KK))
/** A fader's least thickness (≥ 28 real). */
export const minT = () => Math.max(24, 28 * KK)
/** A font size floored at 11 real. */
export const EF = (fs: number) => Math.max(fs, 11 * KK)

export const R = (
  x: number,
  y: number,
  w: number,
  h: number,
  bg: Paint,
  rad: RectNode['rad'] = 0,
  o: { sh?: string; op?: number; hit?: string; img?: string } = {},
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
}
/** A text box. Its size is floored at 11 real; a one-line box grows to 1.2 × the size, about its centre. */
export function T(x: number, y: number, w: number, h0: number, txt: string | number, o: TextOpts = {}): TextNode {
  const fs = EF(o.fs ?? 14)
  const lc = o.lc ?? 1
  const h = Math.max(h0, lc === 1 ? fs * 1.2 : 0)
  return {
    k: 't',
    x,
    y: y - (h - h0) / 2,
    w,
    h,
    txt: String(txt),
    fs,
    fw: o.fw ?? 600,
    c: o.c ?? 'var(--on)',
    mono: !!o.mono,
    ai: o.ai ?? 'center',
    ta: o.ta ?? 'left',
    lc,
    ls: o.ls ?? (o.mono ? -0.04 : -0.01),
    lh: o.lh ?? 1.15,
    op: o.op ?? 1,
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

/** `s` fits w×h in ≤ `lc` lines at `fs` (floored). */
export function fits(s: string, w: number, h: number, fs: number, lc = 1, mono?: boolean, lh = 1.15): boolean {
  const f = EF(fs)
  const n = nLines(s, w, f, mono)
  return n <= lc && n * f * lh <= h + 0.5
}

/** The size (≤ fsMax, never below 14) and line count that fit; null if none. */
export function fitT(s: string, w: number, h: number, fsMax = 14, lcMax = 1, mono?: boolean) {
  for (let fs = fsMax; fs >= Math.min(fsMax, 14); fs -= 1)
    for (let lc = 1; lc <= lcMax; lc++) if (fits(s, w, h, fs, lc, mono)) return { fs, lc }
  return null
}

/**
 * A name that fits, whole words only: the full name → without its first word (the brand) → the model token (a word
 * with a digit) → the last two words → the first word (two-word names only) → the last word → its initials, or ''
 * when `abbr` is false.
 */
export function fitName(s: string, w: number, lc = 1, fs = 14, abbr = true, h?: number): string {
  const H = h ?? lc * EF(fs) * 1.15
  const ws = s.split(' ')
  const tries = [
    s,
    ws.slice(1).join(' '),
    ws.find((y) => /\d/.test(y)),
    ws.slice(-2).join(' '),
    ws.length <= 2 ? ws[0] : '',
    ws[ws.length - 1],
  ]
  for (const c of tries) if (c && fits(c, w, H, fs, lc)) return c
  if (!abbr) return ''
  const ini = ws
    .map((y) => y.charAt(0))
    .join('')
    .toUpperCase()
    .slice(0, 3)
  return fits(ini, w, H, fs, 1, true) ? ini : ''
}

/** A label with its fallbacks for tight boxes. */
export interface Labelled {
  label: string
  short: string
  tiny?: string
}
/** The label, its short form, its first word or the tiny form — whichever fits first; '' if none. */
export function fitLab(d: Labelled, w: number, fs = 14, lines = 1, h?: number): string {
  const H = h ?? lines * EF(fs) * 1.15
  for (const s of [d.label, d.short, d.label.split(' ')[0], d.tiny]) if (s && fits(s, w, H, fs, lines)) return s
  return ''
}

/**
 * A metric label with its fallbacks: "GPU temp" → short "Temp"; one long word → its first five letters ("Frametime" →
 * "Frame"); `tiny` the first word when it's an abbreviation ("CPU"), else three letters.
 */
export function labelled(label: string): Labelled {
  const words = label.split(' ').filter(Boolean)
  const second = words[1] && /^[\p{L}]/u.test(words[1]) ? words[1] : ''
  const short = second ? second[0].toUpperCase() + second.slice(1) : label.length > 6 ? label.slice(0, 5) : label
  return { label, short, tiny: words[0] && words[0].length <= 3 ? words[0] : label.slice(0, 3) }
}

/** Windows "Role (Device)" names: the device in brackets is the title (numeric prefix dropped), the role the subtitle. */
export function shortName(n: string): { title: string; sub: string } {
  const strip = (s: string) => s.replace(/^\d+\s*-\s*/, '').trim()
  const m = n.match(/^(.*?)\s*\((.*)\)\s*$/)
  return m ? { title: strip(m[2]), sub: strip(m[1]) } : { title: strip(n), sub: '' }
}
