import { describe, expect, it } from 'vitest'
import {
  asPalette,
  cellSize,
  createTheme,
  DEFAULT_PALETTE,
  getTheme,
  level,
  OLED_THEME,
  PALETTE_LIST,
  themeCssVars,
  zone,
  zoneFill,
} from './theme'

describe('theme', () => {
  const dark = getTheme('palenight', 'dark')
  const light = getTheme('palenight', 'light')

  it('builds every palette in both schemes, with shadows and compat aliases', () => {
    expect(PALETTE_LIST).toHaveLength(23)
    expect(dark.bg).toMatch(/^#[0-9a-f]{6}$/)
    expect(dark.card).toBe(dark.s1)
    expect(light.cardHi).toMatch(/^rgba\(/)
    expect(dark.shadowCard.elevation).toBeGreaterThan(light.shadowCard.elevation)
    expect(OLED_THEME.bg).toBe('#000000')
  })

  it('emits CSS custom properties for the DOM', () => {
    const v = themeCssVars(dark)
    expect(v['--primary']).toBe(dark.primary)
    expect(v['--shadow']).toMatch(/^0 \d+px \d+px rgba/)
  })

  it('creates themes from a palette, a custom seed and token overrides', () => {
    expect(createTheme()).toEqual(getTheme(DEFAULT_PALETTE, 'dark'))
    expect(createTheme({ palette: 'oceanic', scheme: 'light' }).primary).toBe(getTheme('oceanic', 'light').primary)
    const green = createTheme({ seed: { h: 150 }, scheme: 'light' })
    expect(green.dark).toBe(false)
    expect(green.tertiary).toBe(green.primary) // the secondary seed copies the primary
    const full = createTheme({ seed: { h: 150, c: 0.1, h2: 30, c2: 0.2 } })
    expect(full.tertiary).not.toBe(full.primary)
    expect(createTheme({ seed: { h: 40, c: 0.2 } }).dark).toBe(true)
    const pinned = createTheme({ tokens: { crit: '#e11d48' }, shadowColor: '#112233' })
    expect(pinned.crit).toBe('#e11d48')
    expect(pinned.shadowCard.shadowColor).toBe('#112233')
  })

  it('falls back to the default palette for unknown input', () => {
    expect(asPalette('oceanic')).toBe('oceanic')
    expect(asPalette('nope')).toBe(DEFAULT_PALETTE)
    expect(asPalette(42)).toBe(DEFAULT_PALETTE)
  })

  it('levels ascending and inverse thresholds', () => {
    expect([50, 80, 90].map((v) => level(v, 75, 85))).toEqual([0, 1, 2])
    expect([50, 15, 5].map((v) => level(v, 20, 10))).toEqual([0, 1, 2])
    expect([zone(dark, 50, 75, 85), zone(dark, 80, 75, 85), zone(dark, 90, 75, 85)]).toEqual([
      dark.ok,
      dark.warn,
      dark.crit,
    ])
    expect([zoneFill(dark, 50, 75, 85), zoneFill(dark, 80, 75, 85), zoneFill(dark, 90, 75, 85)]).toEqual([
      dark.primary,
      dark.warn,
      dark.crit,
    ])
  })

  it('fits the largest cell into a screen', () => {
    expect(cellSize(402, 874)).toBe(80) // width-bound: (402 − 32 − 48) / 4
    expect(cellSize(874, 402, 8, 4)).toBe(80) // landscape: the same cell turned 90°
  })
})
