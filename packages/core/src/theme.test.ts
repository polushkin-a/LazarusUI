import { describe, expect, it } from 'vitest'
import { cellSize, createTheme, DEFAULT_PALETTE, getTheme, level, PALETTE_LIST, themeCssVars, zone } from './theme'

describe('theme', () => {
  const dark = getTheme('palenight', 'dark')
  const light = getTheme('palenight', 'light')

  it('builds every palette in both schemes, with shadows', () => {
    expect(PALETTE_LIST).toHaveLength(23)
    expect(dark.bg).toMatch(/^#[0-9a-f]{6}$/)
    expect(dark.shadowCard.elevation).toBeGreaterThan(light.shadowCard.elevation)
  })

  it('a red brand moves the error colour away from itself, in both schemes', () => {
    const hue = (hex: string) => {
      const [r = 0, , b = 0] = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16))
      return b / r
    }
    for (const scheme of ['light', 'dark'] as const) {
      const red = createTheme({ seed: { h: 25, c: 0.2 }, scheme })
      const blue = createTheme({ seed: { h: 250, c: 0.2 }, scheme })
      expect(hue(red.crit)).toBeGreaterThan(hue(blue.crit) + 0.15) // magenta, not red
      expect(blue.crit).toBe(getTheme('cobalt', scheme).crit)
      expect(createTheme({ seed: { h: 25, c: 0.02 }, scheme }).crit).toBe(blue.crit) // a warm grey is no red
    }
  })

  it('emits CSS custom properties for the DOM', () => {
    const v = themeCssVars(dark)
    expect(v['--vsl-primary']).toBe(dark.primary)
    expect(v['--vsl-shadow']).toMatch(/^0 \d+px \d+px rgba/)
  })

  it('a palette is built once: the same object on every call', () => {
    expect(getTheme('oceanic', 'light')).toBe(getTheme('oceanic', 'light'))
    expect(getTheme('oceanic', 'light')).not.toBe(getTheme('oceanic', 'dark'))
    expect([getTheme('oceanic', 'light').dark, getTheme('oceanic', 'dark').dark]).toEqual([false, true])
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
    expect(createTheme({ tokens: { crit: undefined } })).toEqual(createTheme()) // not given
  })

  it('an oklch() token or shadow comes out as an rgba() React Native can paint', () => {
    const t = createTheme({
      tokens: { crit: 'oklch(0.6 0.2 25)', ok: 'oklch(70% 0.15 150 / 0.5)' },
      shadowColor: 'oklch(0 0 0)',
    })
    expect(t.crit).toMatch(/^rgba\(\d+, \d+, \d+, 1\)$/)
    expect(t.ok).toMatch(/^rgba\(\d+, \d+, \d+, 0\.5\)$/)
    expect(t.shadowCard.shadowColor).toBe('rgba(0, 0, 0, 1)')
    expect(createTheme({ tokens: { crit: 'oklch(bad)' } }).crit).toBe('oklch(bad)') // unreadable: left as given
  })

  it('levels ascending and inverse thresholds', () => {
    expect([50, 80, 90].map((v) => level(v, 75, 85))).toEqual([0, 1, 2])
    expect([50, 15, 5].map((v) => level(v, 20, 10))).toEqual([0, 1, 2])
    expect([zone(dark, 50, 75, 85), zone(dark, 80, 75, 85), zone(dark, 90, 75, 85)]).toEqual([
      dark.ok,
      dark.warn,
      dark.crit,
    ])
  })

  it('fits the largest cell into a screen', () => {
    expect(cellSize(402, 874)).toBe(80) // width-bound: (402 − 32 − 48) / 4
    expect(cellSize(874, 402, 8, 4)).toBe(80) // landscape: the same cell turned 90°
  })
})
