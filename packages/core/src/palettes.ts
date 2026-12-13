// v2 palette generator — the single source of colour for both PC (react-native-web) and phone (native RN).
//
// The v2 design expresses every palette as four numbers (a primary hue/chroma + a secondary pair) and
// derives ~20 tokens by holding hue/chroma and varying OKLCH lightness per theme. CSS can do that inline
// with `oklch(…)`, but **native RN understands neither `oklch()` nor CSS variables** — it needs a resolved
// `#rrggbb`. So we evaluate the same formulas here and emit sRGB. One source, both platforms.
//
// ponytail: hand-rolled OKLab→sRGB (Ottosson) instead of pulling culori — it's ~30 lines and zero deps.

export type PaletteV2 =
  | 'palenight'
  | 'oceanic'
  | 'stormy'
  | 'eclipse'
  | 'chili'
  | 'ink'
  | 'sienna'
  | 'wisteria'
  | 'lavender'
  | 'peach'
  | 'tuscan'
  | 'electropop'
  | 'sharp'
  | 'cobalt'
  | 'clear'
  | 'yacht'
  | 'frozen'
  | 'winter'
  | 'meadow'
  | 'breeze'
  | 'harbor'
  | 'gothic'
  | 'crimson'
export type SchemeV2 = 'dark' | 'light'

/** A palette as four oklch numbers: the primary hue/chroma and the secondary (tertiary) hue/chroma. */
export interface Seed {
  /** Primary hue, degrees 0–360. */
  h: number
  /** Primary chroma, 0–0.37 (0 = grey, ~0.15 = vivid). */
  c: number
  /** Secondary hue, degrees. */
  h2: number
  /** Secondary chroma. */
  c2: number
}

/** 4-number seeds, copied verbatim from the v2 design (`[data-palette]` blocks in Tile.dc). */
export const SEEDS: Record<PaletteV2, Seed> = {
  palenight: { h: 300, c: 0.15, h2: 262, c2: 0.13 },
  oceanic: { h: 185, c: 0.1, h2: 225, c2: 0.11 },
  stormy: { h: 250, c: 0.1, h2: 238, c2: 0.07 },
  eclipse: { h: 285, c: 0.09, h2: 300, c2: 0.08 },
  chili: { h: 28, c: 0.19, h2: 40, c2: 0.12 },
  ink: { h: 240, c: 0.04, h2: 100, c2: 0.05 },
  sienna: { h: 55, c: 0.14, h2: 32, c2: 0.17 },
  wisteria: { h: 330, c: 0.17, h2: 305, c2: 0.2 },
  lavender: { h: 310, c: 0.19, h2: 105, c2: 0.1 },
  peach: { h: 45, c: 0.11, h2: 80, c2: 0.11 },
  tuscan: { h: 35, c: 0.18, h2: 315, c2: 0.06 },
  electropop: { h: 328, c: 0.3, h2: 125, c2: 0.24 },
  sharp: { h: 165, c: 0.17, h2: 25, c2: 0.2 },
  cobalt: { h: 255, c: 0.16, h2: 225, c2: 0.09 },
  clear: { h: 160, c: 0.11, h2: 20, c2: 0.1 },
  yacht: { h: 225, c: 0.09, h2: 45, c2: 0.1 },
  frozen: { h: 250, c: 0.11, h2: 215, c2: 0.06 },
  winter: { h: 205, c: 0.07, h2: 200, c2: 0.05 },
  meadow: { h: 80, c: 0.17, h2: 135, c2: 0.22 },
  breeze: { h: 25, c: 0.14, h2: 100, c2: 0.17 },
  harbor: { h: 255, c: 0.09, h2: 65, c2: 0.04 },
  gothic: { h: 15, c: 0.03, h2: 15, c2: 0.015 },
  crimson: { h: 22, c: 0.21, h2: 255, c2: 0.05 },
}

export const PALETTE_ORDER = Object.keys(SEEDS) as PaletteV2[]

// ── OKLCH → sRGB ────────────────────────────────────────────────────────────────────────────────
// L in 0..1, C ≥ 0 (absolute), H in degrees.

function oklchToLinear(L: number, C: number, H: number): [number, number, number] {
  const hr = (H * Math.PI) / 180
  const a = C * Math.cos(hr)
  const b = C * Math.sin(hr)
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b
  const s_ = L - 0.0894841775 * a - 1.291485548 * b
  const l = l_ * l_ * l_
  const m = m_ * m_ * m_
  const s = s_ * s_ * s_
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const inGamut = (L: number, C: number, H: number): boolean => {
  const [r, g, b] = oklchToLinear(L, C, H)
  const e = 1e-3
  return r >= -e && r <= 1 + e && g >= -e && g <= 1 + e && b >= -e && b <= 1 + e
}

/** Pull chroma down (holding L and H) until the colour fits sRGB. A browser does this for us; native won't,
 * so an out-of-gamut electropop/crimson would clip per-channel and shift hue. Bisection preserves hue. */
function fitChroma(L: number, C: number, H: number): number {
  if (C === 0 || inGamut(L, C, H)) return C
  let lo = 0
  let hi = C
  for (let i = 0; i < 25; i++) {
    const mid = (lo + hi) / 2
    if (inGamut(L, mid, H)) lo = mid
    else hi = mid
  }
  return lo
}

const enc = (x: number): number => {
  const c = Math.min(Math.max(x, 0), 1)
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055
}
const hex2 = (v: number): string =>
  Math.round(v * 255)
    .toString(16)
    .padStart(2, '0')

/** `oklch(L C H)` → `#rrggbb` (gamut-mapped). L is a fraction here, not a percent. */
export function oklch(L: number, C: number, H: number): string {
  const [r, g, b] = oklchToLinear(L, fitChroma(L, C, H), H)
  return `#${hex2(enc(r))}${hex2(enc(g))}${hex2(enc(b))}`
}

/** Same, with an alpha channel → `rgba(r, g, b, a)` (for --scrim). */
export function oklcha(L: number, C: number, H: number, a: number): string {
  const [r, g, b] = oklchToLinear(L, fitChroma(L, C, H), H)
  const ch = (x: number) => Math.round(enc(x) * 255)
  return `rgba(${ch(r)}, ${ch(g)}, ${ch(b)}, ${a})`
}

// ── Token set (mirrors the v2 design exactly) ────────────────────────────────────────────────────

export interface TokensV2 {
  bg: string
  s1: string
  s2: string
  s3: string
  on: string
  onVar: string
  outline: string
  track: string
  primary: string
  onPrimary: string
  pc: string
  onPc: string
  tertiary: string
  /** Ink on a solid `tertiary` fill (a tertiary button). */
  onTertiary: string
  tc: string
  onTc: string
  ok: string
  okC: string
  warn: string
  warnC: string
  crit: string
  critC: string
  onStatus: string
  scrim: string
}

/** Tile accent hues: a slider / tile in its own colour, beside the theme's. */
export const ACCENT_HUES = { orange: 50, teal: 190, blue: 250, violet: 295, pink: 350 } as const
export type AccentHue = keyof typeof ACCENT_HUES
/** A named accent hue's tones. */
export const accentTones = (hue: AccentHue, dark: boolean) => hueTones(ACCENT_HUES[hue], dark)

/** Any hue's primary / on-primary / container / on-container, with the palettes' lightness for the scheme. */
export function hueTones(h: number, dark: boolean) {
  return dark
    ? {
        primary: oklch(0.8, 0.14, h),
        onPrimary: oklch(0.22, 0.1, h),
        pc: oklch(0.34, 0.1, h),
        onPc: oklch(0.92, 0.07, h),
      }
    : {
        primary: oklch(0.56, 0.17, h),
        onPrimary: oklch(0.99, 0.01, h),
        pc: oklch(0.9, 0.07, h),
        onPc: oklch(0.28, 0.12, h),
      }
}

/** Resolve one palette+scheme to concrete sRGB tokens. Formulas are 1:1 with the v2 `[data-theme]` blocks. */
export function genTokens(name: PaletteV2, scheme: SchemeV2): TokensV2 {
  return genTokensFromSeed(SEEDS[name], scheme, { critHue: name === 'crimson' ? 350 : undefined })
}

/** Any seed → concrete sRGB tokens with the same formulas as the 23 built-in palettes. `critHue` moves the
 * error colour (the crimson palette pushes it to 350 so it doesn't collide with its own red primary). */
export function genTokensFromSeed(seed: Seed, scheme: SchemeV2, opts: { critHue?: number } = {}): TokensV2 {
  const { h, c, h2, c2 } = seed
  const crimsonCrit = opts.critHue !== undefined
  const ch = opts.critHue ?? 350
  if (scheme === 'dark') {
    return {
      bg: oklch(0.14, c * 0.12, h),
      s1: oklch(0.225, c * 0.2, h),
      s2: oklch(0.27, c * 0.24, h),
      s3: oklch(0.315, c * 0.28, h),
      on: oklch(0.965, c * 0.08, h),
      onVar: oklch(0.75, c * 0.2, h),
      outline: oklch(0.35, c * 0.24, h),
      track: oklch(0.31, c * 0.26, h),
      primary: oklch(0.8, c, h),
      onPrimary: oklch(0.22, c * 0.7, h),
      pc: oklch(0.34, c * 0.75, h),
      onPc: oklch(0.92, c * 0.5, h),
      tertiary: oklch(0.8, c2, h2),
      onTertiary: oklch(0.22, c2 * 0.7, h2),
      tc: oklch(0.33, c2 * 0.7, h2),
      onTc: oklch(0.92, c2 * 0.5, h2),
      ok: oklch(0.82, 0.17, 148),
      okC: oklch(0.31, 0.07, 148),
      warn: oklch(0.86, 0.15, 85),
      warnC: oklch(0.33, 0.07, 80),
      crit: crimsonCrit ? oklch(0.74, 0.19, ch) : oklch(0.71, 0.19, 22),
      critC: crimsonCrit ? oklch(0.32, 0.09, ch) : oklch(0.32, 0.09, 22),
      onStatus: oklch(0.2, 0.03, h),
      scrim: oklcha(0.08, 0.01, h, 0.62),
    }
  }
  return {
    bg: oklch(0.965, c * 0.12, h),
    s1: oklch(0.996, c * 0.03, h),
    s2: oklch(0.935, c * 0.16, h),
    s3: oklch(0.9, c * 0.2, h),
    on: oklch(0.22, c * 0.25, h),
    onVar: oklch(0.47, c * 0.25, h),
    outline: oklch(0.87, c * 0.18, h),
    track: oklch(0.9, c * 0.22, h),
    primary: oklch(0.5, c * 1.05, h),
    onPrimary: oklch(0.99, 0.01, h),
    pc: oklch(0.9, c * 0.55, h),
    onPc: oklch(0.28, c * 0.8, h),
    tertiary: oklch(0.5, c2, h2),
    onTertiary: oklch(0.99, 0.01, h2),
    tc: oklch(0.91, c2 * 0.5, h2),
    onTc: oklch(0.28, c2 * 0.8, h2),
    // Light status colours sit at L ≈ 0.5 so they read at 4.5:1 as text on bg / s1 / s2, on their own
    // containers, and under white `onStatus` ink (contrast.test.ts holds every palette to it).
    ok: oklch(0.49, 0.15, 148),
    okC: oklch(0.92, 0.06, 148),
    warn: oklch(0.52, 0.14, 62),
    warnC: oklch(0.93, 0.07, 85),
    crit: crimsonCrit ? oklch(0.52, 0.22, ch) : oklch(0.52, 0.2, 25),
    critC: crimsonCrit ? oklch(0.93, 0.05, ch) : oklch(0.92, 0.05, 22),
    onStatus: oklch(0.99, 0, 0),
    scrim: oklcha(0.2, 0.02, h, 0.35),
  }
}
