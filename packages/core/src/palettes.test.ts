import { describe, expect, it } from 'vitest'
import { ACCENT_HUES, type AccentHue, accentTones, genTokens, oklch, PALETTE_ORDER, type TokensV2 } from './palettes'
import { getTheme, huePaint, themeCssVars } from './theme'

const HEX = /^#[0-9a-f]{6}$/
const rgb = (h: string): [number, number, number] => [
  parseInt(h.slice(1, 3), 16),
  parseInt(h.slice(3, 5), 16),
  parseInt(h.slice(5, 7), 16),
]
// perceptual-ish luminance, monotonic enough to check a lightness ladder
const lum = (h: string): number => {
  const [r, g, b] = rgb(h)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

describe('oklch → sRGB', () => {
  it('emits a 6-digit hex', () => {
    expect(oklch(0.8, 0.15, 300)).toMatch(HEX)
    expect(oklch(0, 0, 0)).toBe('#000000')
    expect(oklch(1, 0, 0)).toBe('#ffffff')
  })

  it('gamut-maps high-chroma to the sRGB surface while keeping the hue', () => {
    // electropop primary (hue 328) is out of sRGB; fitChroma projects it onto the gamut edge (a channel
    // may legitimately hit 255) — the test is that the hue survives: for magenta, green stays the minimum.
    const p = oklch(0.8, 0.3, 328)
    expect(p).toMatch(HEX)
    const [r, g, b] = rgb(p)
    expect(g).toBeLessThan(r)
    expect(g).toBeLessThan(b)
  })

  it('matches the design reference for palenight primary (light lavender-purple)', () => {
    // design used ~#B9A4FF as an approximate link fallback; the exact oklch is a touch brighter/bluer.
    const [r, g, b] = rgb(oklch(0.8, 0.15, 300))
    expect(r).toBeGreaterThan(178)
    expect(r).toBeLessThan(212)
    expect(g).toBeGreaterThan(150)
    expect(g).toBeLessThan(185)
    expect(b).toBeGreaterThan(235)
  })
})

describe('genTokens', () => {
  const KEYS: (keyof TokensV2)[] = [
    'bg',
    's1',
    's2',
    's3',
    'on',
    'onVar',
    'outline',
    'track',
    'primary',
    'onPrimary',
    'pc',
    'onPc',
    'tertiary',
    'tc',
    'onTc',
    'ok',
    'okC',
    'warn',
    'warnC',
    'crit',
    'critC',
    'onStatus',
  ]

  it('produces valid colours for every palette × scheme', () => {
    for (const name of PALETTE_ORDER) {
      for (const scheme of ['dark', 'light'] as const) {
        const t = genTokens(name, scheme)
        for (const k of KEYS) expect(t[k], `${name}/${scheme}.${k}`).toMatch(HEX)
        expect(t.scrim).toMatch(/^rgba\(/)
      }
    }
  })

  it('dark surfaces climb bg < s1 < s2 < s3', () => {
    for (const name of PALETTE_ORDER) {
      const t = genTokens(name, 'dark')
      expect(lum(t.bg), `${name}.bg<s1`).toBeLessThan(lum(t.s1))
      expect(lum(t.s1), `${name}.s1<s2`).toBeLessThan(lum(t.s2))
      expect(lum(t.s2), `${name}.s2<s3`).toBeLessThan(lum(t.s3))
    }
  })

  it('light surfaces are brighter than dark ones (theme really flips)', () => {
    for (const name of PALETTE_ORDER) {
      expect(lum(genTokens(name, 'light').bg)).toBeGreaterThan(lum(genTokens(name, 'dark').bg))
    }
  })

  it('crimson overrides crit to the magenta hue, others keep red', () => {
    const [, , cb] = rgb(genTokens('crimson', 'dark').crit)
    const [pr, , pb] = rgb(genTokens('palenight', 'dark').crit)
    expect(cb).toBeGreaterThan(pb) // crimson crit (hue 350) carries far more blue than a plain red crit
    expect(pr).toBeGreaterThan(pb) // … and that plain red crit stays red-dominant
  })
})

describe('tile accent hues and the fader handle (WIDGET_SETTINGS §5c)', () => {
  it('a hue is bright on dark with dark ink, deep on light with light ink', () => {
    for (const h of Object.keys(ACCENT_HUES) as AccentHue[]) {
      const d = accentTones(h, true)
      const l = accentTones(h, false)
      expect(lum(d.primary)).toBeGreaterThan(lum(d.onPrimary))
      expect(lum(l.primary)).toBeLessThan(lum(l.onPrimary))
      expect(lum(d.pc)).toBeLessThan(lum(d.onPc))
      expect(lum(l.pc)).toBeGreaterThan(lum(l.onPc))
    }
  })
  it('the handle is the light ink on dark and the slider colour on light', () => {
    const dark = getTheme('palenight', 'dark')
    const light = getTheme('palenight', 'light')
    expect(themeCssVars(dark)['--fader-hd']).toBe(dark.on)
    expect(themeCssVars(light)['--fader-hd']).toBe(light.primary)
  })
  it("an item's own hue resolves per theme; its handle follows the same rule", () => {
    const dark = getTheme('palenight', 'dark')
    const light = getTheme('palenight', 'light')
    expect(huePaint(dark, 210, 'primary')).toBe(oklch(0.8, 0.14, 210))
    expect(huePaint(light, 210, 'on-pc')).toBe(oklch(0.28, 0.12, 210))
    expect(huePaint(dark, 210, 'hd')).toBe(dark.on)
    expect(huePaint(light, 210, 'hd')).toBe(oklch(0.56, 0.17, 210))
    expect(huePaint(light, 210, 'nope')).toBe('transparent')
  })
})
