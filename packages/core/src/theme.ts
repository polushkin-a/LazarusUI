import { DEFAULT_COLS, DEFAULT_ROWS, GRID_GAP, GRID_PAD, maxCellFor } from './grid'
import {
  genTokens,
  genTokensFromSeed,
  hueTones,
  PALETTE_ORDER,
  type PaletteV2,
  SEEDS,
  type Seed,
  type TokensV2,
} from './palettes'

// Colours come from the v2 oklch generator (`./palettes`). This file assembles a full RN-ready
// `Theme` from those tokens: it adds the things the generator doesn't carry (shadows), and — for now —
// keeps a handful of **deprecated compat aliases** (card/sheet/blue/…) so the existing widgets keep
// compiling while they migrate to the v2 token names. Delete the aliases once nothing reads them.

export type Palette = PaletteV2
export type Scheme = 'dark' | 'light'

export interface Shadow {
  shadowColor: string
  shadowOffset: { width: number; height: number }
  shadowOpacity: number
  shadowRadius: number
  elevation: number
}

export interface Theme extends TokensV2 {
  /** A dark scheme (some tokens derive differently: the fader handle). */
  dark: boolean
  // shadows (RN elevation — not expressible as an oklch token)
  shadowCard: Shadow
  shadowButton: Shadow
  // ── deprecated compat aliases → remove after widgets migrate to the v2 tokens above ──
  /** @deprecated use `s1` */ card: string
  /** @deprecated */ cardHi: string
  /** @deprecated */ cardHiStop: number
  /** @deprecated use `bg` */ sheet: string
  /** @deprecated use `s1` */ sheetCard: string
  /** @deprecated */ wash: string
  /** @deprecated */ inset: string
  /** @deprecated use `primary` */ blue: string
  /** @deprecated use `tertiary` */ cyan: string
  /** @deprecated use `warn` */ orange: string
  /** @deprecated */ glow: string
}

const shadow = (color: string, h: number, r: number, o: number, e: number): Shadow => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: h },
  shadowOpacity: o,
  shadowRadius: r,
  elevation: e,
})

const rgb = (hex: string): [number, number, number] => {
  const h = hex.replace('#', '')
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
}
const alpha = (hex: string, a: number): string => {
  const [r, g, b] = rgb(hex)
  return `rgba(${r}, ${g}, ${b}, ${a})`
}

/** Wrap a v2 token set into a full Theme (shadows + compat aliases). */
function buildTheme(t: TokensV2, dark: boolean, shadowColor?: string): Theme {
  const sh = shadowColor ?? (dark ? '#000000' : '#3a3a55')
  return {
    ...t,
    dark,
    shadowCard: shadow(sh, dark ? 12 : 10, dark ? 28 : 24, dark ? 0.35 : 0.16, dark ? 8 : 5),
    shadowButton: shadow(sh, 4, 14, dark ? 0.25 : 0.3, dark ? 4 : 3),
    // aliases
    card: t.s1,
    cardHi: dark ? 'rgba(255,255,255,0.05)' : alpha(t.primary, 0.05),
    cardHiStop: dark ? 0.42 : 0.46,
    sheet: t.bg,
    sheetCard: t.s1,
    wash: alpha(t.on, 0.05),
    inset: dark ? 'rgba(0,0,0,0.22)' : alpha(t.on, 0.06),
    blue: t.primary,
    cyan: t.tertiary,
    orange: t.warn,
    glow: alpha(t.crit, dark ? 0.5 : 0.4),
  }
}

/** All 23 palettes × {dark, light}, generated from the four oklch seed numbers. */
export const THEMES = Object.fromEntries(
  PALETTE_ORDER.map((p) => [
    p,
    { dark: buildTheme(genTokens(p, 'dark'), true), light: buildTheme(genTokens(p, 'light'), false) },
  ]),
) as Record<Palette, Record<Scheme, Theme>>

export const getTheme = (palette: Palette, scheme: Scheme): Theme => THEMES[palette][scheme]

export interface CreateThemeOptions {
  /** Start from a built-in palette (default `palenight`)… */
  palette?: Palette
  /** …or from your own colour seed: `{ h, c, h2, c2 }` in oklch (hue in degrees, chroma 0–0.37). Missing
   * secondary values copy the primary. Wins over `palette`. */
  seed?: Partial<Seed> & { h: number }
  /** `dark` (default) or `light`. */
  scheme?: Scheme
  /** Pin any token to an exact colour (any CSS colour on the web; hex/rgb on native). Applied last. */
  tokens?: Partial<TokensV2>
  /** Colour of both shadows (defaults to black on dark, slate on light). */
  shadowColor?: string
}

/**
 * Build a Theme of your own: a built-in palette, a custom oklch seed, and/or exact token overrides.
 *
 * ```ts
 * createTheme({ seed: { h: 150, c: 0.14 }, scheme: 'light', tokens: { crit: '#e11d48' } })
 * ```
 */
export function createTheme(opts: CreateThemeOptions = {}): Theme {
  const scheme = opts.scheme ?? 'dark'
  const base = opts.seed
    ? genTokensFromSeed(
        {
          h: opts.seed.h,
          c: opts.seed.c ?? 0.14,
          h2: opts.seed.h2 ?? opts.seed.h,
          c2: opts.seed.c2 ?? opts.seed.c ?? 0.14,
        },
        scheme,
      )
    : genTokens(opts.palette ?? DEFAULT_PALETTE, scheme)
  return buildTheme({ ...base, ...opts.tokens }, scheme === 'dark', opts.shadowColor)
}

/** The active Theme as CSS custom properties for the PC chrome (applied inline on the root element), so the
 * hand-written HTML/CSS surfaces track the active palette from one source. Structural extras stay in
 * index.css keyed on [data-theme]. */
export function themeCssVars(t: Theme): Record<string, string> {
  const sc = t.shadowCard
  return {
    '--bg': t.bg,
    '--s1': t.s1,
    '--s2': t.s2,
    '--s3': t.s3,
    '--on': t.on,
    '--on-var': t.onVar,
    '--outline': t.outline,
    '--track': t.track,
    '--primary': t.primary,
    '--on-primary': t.onPrimary,
    '--pc': t.pc,
    '--on-pc': t.onPc,
    '--tertiary': t.tertiary,
    '--on-tertiary': t.onTertiary,
    '--tc': t.tc,
    '--on-tc': t.onTc,
    '--ok': t.ok,
    '--ok-c': t.okC,
    '--warn': t.warn,
    '--warn-c': t.warnC,
    '--crit': t.crit,
    '--crit-c': t.critC,
    '--on-status': t.onStatus,
    '--scrim': t.scrim,
    // The fader handle: a light bar on dark, the slider's own colour on light (never black).
    '--fader-hd': t.dark ? t.on : t.primary,
    '--shadow': `0 ${sc.shadowOffset.height}px ${sc.shadowRadius}px ${alpha(sc.shadowColor, sc.shadowOpacity)}`,
    // ── compat CSS vars: the hand-written PC chrome still references these names. Emit them from the v2
    // tokens so every palette renders in v2 colours without touching the chrome yet (migrate in Phase 5). ──
    '--card': t.s1,
    '--card-hi': t.cardHi,
    '--blue': t.blue,
    '--cyan': t.cyan,
    '--orange': t.orange,
    '--sheet-bg': t.s2,
    '--sheet-border': t.outline,
    '--guide': alpha(t.on, 0.14),
  }
}

/**
 * A per-item colour the sizing engine writes `var(--hue-<h>-<part>)` (a Wave Link channel in its own colour): the hue's
 * tone for this theme — `primary`, `on-primary`, `pc`, `on-pc`, or `hd` (the fader handle: light ink on dark, the colour
 * itself on light). Unknown parts → transparent.
 */
export function huePaint(t: Theme, h: number, part: string): string {
  const x = hueTones(h, t.dark)
  const map: Record<string, string> = { primary: x.primary, 'on-primary': x.onPrimary, pc: x.pc, 'on-pc': x.onPc }
  return part === 'hd' ? (t.dark ? t.on : x.primary) : (map[part] ?? 'transparent')
}

/** Type guard for a persisted palette string (localStorage / phone intent) → falls back to the default. */
export const asPalette = (v: unknown): Palette =>
  typeof v === 'string' && v in THEMES ? (v as Palette) : DEFAULT_PALETTE

/** OLED power-saver — mobile-only, dark-only, standalone (not part of the palette grid). Max black to keep
 * pixels off; severity shown by brightness, not hue. */
export const OLED_THEME: Theme = buildTheme(
  {
    bg: '#000000',
    s1: '#000000',
    s2: '#0B0B0B',
    s3: '#161616',
    on: '#F2F2F2',
    onVar: '#8A8A8A',
    outline: 'rgba(255,255,255,0.16)',
    track: 'rgba(255,255,255,0.12)',
    primary: '#FFFFFF',
    onPrimary: '#000000',
    pc: '#1A1A1A',
    onPc: '#F2F2F2',
    tertiary: '#C8C8C8',
    onTertiary: '#000000',
    tc: '#161616',
    onTc: '#F2F2F2',
    ok: '#9A9A9A',
    okC: '#141414',
    warn: '#CFCFCF',
    warnC: '#141414',
    crit: '#FFFFFF',
    critC: '#141414',
    onStatus: '#000000',
    scrim: 'rgba(0,0,0,0.62)',
  },
  true,
)

/** Palette metadata for the picker (canon PC Settings): a sentence-case label + a two-tone swatch — the
 * primary hue as the dot, the secondary hue as its ring, both at 74% lightness. */
const LABELS: Record<Palette, string> = {
  palenight: 'Palenight',
  oceanic: 'Oceanic',
  stormy: 'Stormy morning',
  eclipse: 'Blue eclipse',
  chili: 'Chili spice',
  ink: 'Ink wash',
  sienna: 'Burnt sienna',
  wisteria: 'Wisteria bloom',
  lavender: 'Lavender fields',
  peach: 'Fresh peach',
  tuscan: 'Tuscan sunset',
  electropop: 'Electropop',
  sharp: 'Sharp edge',
  cobalt: 'Cobalt sky',
  clear: 'Quite clear',
  yacht: 'Yacht club',
  frozen: 'Frozen lake',
  winter: 'Winter chill',
  meadow: 'Wildflower meadow',
  breeze: 'Summer breeze',
  harbor: 'Harbor haze',
  gothic: 'Gothic noir',
  crimson: 'Crimson',
}

export const PALETTE_LIST: { name: Palette; label: string; swatch: string; swatch2: string }[] = PALETTE_ORDER.map(
  (name) => {
    const { h, c, h2, c2 } = SEEDS[name]
    return { name, label: LABELS[name], swatch: `oklch(74% ${c} ${h})`, swatch2: `oklch(74% ${c2} ${h2})` }
  },
)

export const DEFAULT_PALETTE: Palette = 'palenight'

// Grid geometry is owned by the grid engine (`grid.ts`); GRID just re-groups those constants for the RN widgets.
export const GRID = { cols: DEFAULT_COLS, rows: DEFAULT_ROWS, gap: GRID_GAP, pad: GRID_PAD } as const

export const RADII = {
  widget: 24,
  icon: 12,
  bar: 4,
  art: 14,
} as const

export const SPACING = {
  widget: 14,
  compact: 10,
  inner: 12,
  header: 56,
  touch: 48,
} as const

// v2 fonts: Geist Mono for numbers/codes, Onest for UI prose/labels. On native load them with
// @expo-google-fonts (`useFonts`); on the web `LAZARUS_CSS` (./css) aliases these names to the web fonts. A
// family name encodes its weight, so an Onest/Geist fontFamily makes fontWeight redundant — fontWeight stays
// only as a fallback for surfaces that haven't loaded the font yet.
export const FONT = {
  mono: 'GeistMono_800ExtraBold',
  monoBold: 'GeistMono_700Bold',
  /** Regular-weight mono for secondary read-outs (an action's target path, sensor keys). */
  monoReg: 'GeistMono_400Regular',
  ui: 'Onest_400Regular',
  uiMed: 'Onest_600SemiBold',
  uiBold: 'Onest_700Bold',
} as const

export const TYPE = {
  primary: { fontFamily: FONT.mono, fontSize: 58, letterSpacing: -1.74 },
  value: { fontFamily: FONT.mono, fontSize: 26, letterSpacing: -0.26 },
  bar: { fontFamily: FONT.mono, fontSize: 20, letterSpacing: 0 },
  small: { fontFamily: FONT.monoBold, fontSize: 14, letterSpacing: 0 },
  label: { fontFamily: FONT.uiBold, fontWeight: '700' as const, fontSize: 10, letterSpacing: 1.8 },
  micro: { fontFamily: FONT.uiBold, fontWeight: '700' as const, fontSize: 9.5, letterSpacing: 1.52 },
  track: { fontFamily: FONT.uiBold, fontWeight: '700' as const, fontSize: 16, letterSpacing: 0 },
  secondary: { fontFamily: FONT.ui, fontWeight: '400' as const, fontSize: 12, letterSpacing: 0 },
} as const

export function cellSize(w: number, h: number, cols: number = GRID.cols, rows: number = GRID.rows): number {
  return maxCellFor(cols, rows, w, h)
}

/** A reading's status: 0 ok, 1 warn, 2 crit. Thresholds normally ascend (higher is worse — temperatures);
 * pass them descending (warn > crit) for an inverse scale where LOWER is worse (an SSD's remaining life). */
export function level(v: number, warn: number, crit: number): 0 | 1 | 2 {
  if (warn > crit) return v <= crit ? 2 : v <= warn ? 1 : 0
  return v >= crit ? 2 : v >= warn ? 1 : 0
}

export function zone(t: Theme, v: number, warn: number, crit: number): string {
  const l = level(v, warn, crit)
  return l === 2 ? t.crit : l === 1 ? t.warn : t.ok
}

// v2 Tile canon fill colour (bars, gauge arcs): the OK state fills with `primary`, not the green `ok`
// status — `bc: var(--${st==='ok'?'primary':st})`. Green (`ok`) is reserved for voice/speaking accents.
export function zoneFill(t: Theme, v: number, warn: number, crit: number): string {
  const l = level(v, warn, crit)
  return l === 2 ? t.crit : l === 1 ? t.warn : t.primary
}
