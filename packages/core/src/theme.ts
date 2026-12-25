import { parseColor, withAlpha } from './color'
import { DEFAULT_COLS, DEFAULT_ROWS, GRID_GAP, GRID_PAD, maxCellFor } from './grid'
import {
  genTokens,
  genTokensFromSeed,
  hueTones,
  PALETTE_ORDER,
  type Palette,
  SEEDS,
  type Seed,
  type Scheme,
  type Tokens,
} from './palettes'

// Colours come from the oklch generator (`./palettes`). This file assembles a full RN-ready
// `Theme` from those tokens and adds what the generator doesn't carry (shadows).

export interface Shadow {
  shadowColor: string
  shadowOffset: { width: number; height: number }
  shadowOpacity: number
  shadowRadius: number
  elevation: number
}

export interface Theme extends Tokens {
  /** A dark scheme (some tokens derive differently: the fader handle). */
  dark: boolean
  /** React Native: multiplies the corner radii (the `radiusScale` of its VesselProvider). Default 1. */
  radiusScale?: number
  /** React Native: multiplies the sizes of the controls (the `scale` of its VesselProvider). Default 1. */
  scale?: number
  /** React Native: multiplies the text of the controls (the `fontScale` of its VesselProvider). Default 1. */
  fontScale?: number
  // shadows (RN elevation — not expressible as an oklch token)
  shadowCard: Shadow
  shadowButton: Shadow
}

const shadow = (color: string, h: number, r: number, o: number, e: number): Shadow => ({
  shadowColor: color,
  shadowOffset: { width: 0, height: h },
  shadowOpacity: o,
  shadowRadius: r,
  elevation: e,
})

/** Wrap a token set into a full Theme (adds the shadows). */
function buildTheme(t: Tokens, dark: boolean, shadowColor?: string): Theme {
  const sh = shadowColor ?? (dark ? '#000000' : '#3a3a55')
  return {
    ...t,
    dark,
    shadowCard: shadow(sh, dark ? 12 : 10, dark ? 28 : 24, dark ? 0.35 : 0.16, dark ? 8 : 5),
    shadowButton: shadow(sh, 4, 14, dark ? 0.25 : 0.3, dark ? 4 : 3),
  }
}

const built = new Map<string, Theme>()

/** A built-in palette's Theme, generated from its four oklch seed numbers on the first call; later calls return the
 * same object, so it is safe to pass in render. */
export function getTheme(palette: Palette, scheme: Scheme): Theme {
  const key = `${palette}/${scheme}`
  let theme = built.get(key)
  if (!theme) {
    theme = buildTheme(genTokens(palette, scheme), scheme === 'dark')
    built.set(key, theme)
  }
  return theme
}

export interface CreateThemeOptions {
  /** Start from a built-in palette (default `palenight`)… */
  palette?: Palette
  /** …or from your own colour seed: `{ h, c, h2, c2 }` in oklch (hue in degrees, chroma 0–0.37). Missing
   * secondary values copy the primary. Wins over `palette`. */
  seed?: Partial<Seed> & { h: number }
  /** `dark` (default) or `light`. */
  scheme?: Scheme
  /** Pin any token to an exact colour: hex, `rgb()` / `rgba()` or `oklch()` everywhere; on the web also any other CSS
   * colour (derived translucent tokens then use `color-mix()`). Applied last. */
  tokens?: Partial<Tokens>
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
  return buildTheme(
    { ...base, ...paintable(opts.tokens) },
    scheme === 'dark',
    opts.shadowColor && toPaint(opts.shadowColor),
  )
}

/** An `oklch()` colour as the `rgba()` React Native can paint (the browser takes either); others as given. */
const toPaint = (c: string): string => (/^\s*oklch\(/i.test(c) && parseColor(c) ? withAlpha(c, 1) : c)
const paintable = (tokens: Partial<Tokens> | undefined): Partial<Tokens> =>
  Object.fromEntries(Object.entries(tokens ?? {}).map(([k, v]) => [k, toPaint(v as string)]))

/** The active Theme as CSS custom properties for DOM surfaces (applied inline on the root element), so the
 * hand-written HTML/CSS surfaces track the active palette from one source. Structural extras stay in
 * index.css keyed on [data-theme]. */
export function themeCssVars(t: Theme): Record<string, string> {
  const sc = t.shadowCard
  return {
    '--vsl-bg': t.bg,
    '--vsl-s1': t.s1,
    '--vsl-s2': t.s2,
    '--vsl-s3': t.s3,
    '--vsl-on': t.on,
    '--vsl-on-var': t.onVar,
    '--vsl-outline': t.outline,
    '--vsl-track': t.track,
    '--vsl-primary': t.primary,
    '--vsl-on-primary': t.onPrimary,
    '--vsl-pc': t.pc,
    '--vsl-on-pc': t.onPc,
    '--vsl-tertiary': t.tertiary,
    '--vsl-on-tertiary': t.onTertiary,
    '--vsl-tc': t.tc,
    '--vsl-on-tc': t.onTc,
    '--vsl-ok': t.ok,
    '--vsl-ok-c': t.okC,
    '--vsl-warn': t.warn,
    '--vsl-warn-c': t.warnC,
    '--vsl-crit': t.crit,
    '--vsl-crit-c': t.critC,
    '--vsl-on-status': t.onStatus,
    '--vsl-scrim': t.scrim,
    // The fader handle: a light bar on dark, the slider's own colour on light (never black).
    '--vsl-fader-hd': t.dark ? t.on : t.primary,
    '--vsl-shadow': `0 ${sc.shadowOffset.height}px ${sc.shadowRadius}px ${withAlpha(sc.shadowColor, sc.shadowOpacity)}`,
  }
}

/**
 * The colour behind `var(--hue-<h>-<part>)` (one item drawn in its own hue, e.g. a channel or a tag): the hue's
 * tone for this theme — `primary`, `on-primary`, `pc`, `on-pc`, or `hd` (the fader handle: light ink on dark, the
 * colour itself on light). Unknown parts → transparent.
 */
export function huePaint(t: Theme, h: number, part: string): string {
  const x = hueTones(h, t.dark)
  const map: Record<string, string> = { primary: x.primary, 'on-primary': x.onPrimary, pc: x.pc, 'on-pc': x.onPc }
  return part === 'hd' ? (t.dark ? t.on : x.primary) : (map[part] ?? 'transparent')
}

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

/** Palette metadata for the picker : a sentence-case label + a two-tone swatch — the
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

// fonts: Geist Mono for numbers/codes, Onest for UI prose/labels. On native load them with
// @expo-google-fonts (`useFonts`); on the web `VESSEL_CSS` (./css) aliases these names to the web fonts. A
// family name encodes its weight, so an Onest/Geist fontFamily makes fontWeight redundant — fontWeight stays
// only as a fallback for surfaces that haven't loaded the font yet.
export const FONT = {
  /** Read-outs: values, badges, page numbers. */
  monoBold: 'GeistMono_700Bold',
  /** Small numbers: chip counts, scale marks. */
  monoSemi: 'GeistMono_600SemiBold',
  /** Keyboard shortcuts in menus and option rows. */
  monoMedium: 'GeistMono_500Medium',
  /** Secondary read-outs (paths, keys). */
  monoReg: 'GeistMono_400Regular',
  ui: 'Onest_400Regular',
  uiMedium: 'Onest_500Medium',
  uiSemi: 'Onest_600SemiBold',
  uiBold: 'Onest_700Bold',
  uiExtra: 'Onest_800ExtraBold',
} as const

/** The type scale, sizes and tracking in px at scale 1: spread a role into a React Native `Text` style. The variants
 * of the web package's `Text` have the same names and values. */
export const TYPE = {
  // numbers — Geist Mono, tighter the larger they are
  displayNum: { fontFamily: FONT.monoBold, fontWeight: '700', fontSize: 64, letterSpacing: -4.48 },
  metricNum: { fontFamily: FONT.monoBold, fontWeight: '700', fontSize: 26, letterSpacing: -1.56 },
  barNum: { fontFamily: FONT.monoBold, fontWeight: '700', fontSize: 20, letterSpacing: -1 },
  microNum: { fontFamily: FONT.monoSemi, fontWeight: '600', fontSize: 12, letterSpacing: 0 },
  // UI text — Onest
  display: { fontFamily: FONT.uiExtra, fontWeight: '800', fontSize: 64, letterSpacing: -3.2 },
  headline: { fontFamily: FONT.uiExtra, fontWeight: '800', fontSize: 34, letterSpacing: -1.19 },
  title: { fontFamily: FONT.uiBold, fontWeight: '700', fontSize: 20, letterSpacing: -0.4 },
  subtitle: { fontFamily: FONT.uiBold, fontWeight: '700', fontSize: 16, letterSpacing: 0 },
  body: { fontFamily: FONT.ui, fontWeight: '400', fontSize: 15, letterSpacing: 0 },
  /** A field's label. */
  label: { fontFamily: FONT.uiSemi, fontWeight: '600', fontSize: 13.5, letterSpacing: 0 },
  /** A grid tile's label. */
  tileLabel: { fontFamily: FONT.uiSemi, fontWeight: '600', fontSize: 13, letterSpacing: 0 },
  button: { fontFamily: FONT.uiBold, fontWeight: '700', fontSize: 15, letterSpacing: -0.15 },
  caption: { fontFamily: FONT.uiMedium, fontWeight: '500', fontSize: 12, letterSpacing: 0 },
  /** Pair it with `textTransform: 'uppercase'`. */
  overline: { fontFamily: FONT.uiBold, fontWeight: '700', fontSize: 12, letterSpacing: 0.72 },
  code: { fontFamily: FONT.monoMedium, fontWeight: '500', fontSize: 13, letterSpacing: 0 },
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

// Tile canon fill colour (bars, gauge arcs): the OK state fills with `primary`, not the green `ok`
// status — `bc: var(--${st==='ok'?'primary':st})`. Green (`ok`) is reserved for voice/speaking accents.
export function zoneFill(t: Theme, v: number, warn: number, crit: number): string {
  const l = level(v, warn, crit)
  return l === 2 ? t.crit : l === 1 ? t.warn : t.primary
}
