import { describe, expect, it } from 'vitest'
import { parseColor, withAlpha } from './color'
import { createTheme, themeCssVars } from './theme'

describe('parseColor', () => {
  it('reads hex in all four lengths', () => {
    expect(parseColor('#fff')).toEqual([255, 255, 255, 1])
    expect(parseColor('#0f08')).toEqual([0, 255, 0, 136 / 255])
    expect(parseColor('#E11D48')).toEqual([225, 29, 72, 1])
    expect(parseColor('#00000080')).toEqual([0, 0, 0, 128 / 255])
  })
  it('reads rgb() / rgba() in comma and space syntax, numbers or percents', () => {
    expect(parseColor('rgb(1, 2, 3)')).toEqual([1, 2, 3, 1])
    expect(parseColor('rgba(1,2,3,0.5)')).toEqual([1, 2, 3, 0.5])
    expect(parseColor('rgb(100% 0% 0% / 50%)')).toEqual([255, 0, 0, 0.5])
  })
  it('reads oklch() through the gamut-mapped converter', () => {
    expect(parseColor('oklch(100% 0 0)')).toEqual([255, 255, 255, 1])
    expect(parseColor('oklch(0 0 0 / 0.2)')).toEqual([0, 0, 0, 0.2])
  })
  it('anything else is not read', () => {
    for (const c of ['red', 'hsl(0 50% 50%)', 'var(--x)', '#12', 'rgb(1, 2)', 'rgb(a, b, c)']) {
      expect(parseColor(c)).toBeNull()
    }
  })
})

describe('withAlpha', () => {
  it('multiplies the colour’s own alpha', () => {
    expect(withAlpha('#000000', 0.5)).toBe('rgba(0, 0, 0, 0.5)')
    expect(withAlpha('rgba(10, 20, 30, 0.5)', 0.5)).toBe('rgba(10, 20, 30, 0.25)')
  })
  it('falls back to color-mix() for colours only a browser knows', () => {
    expect(withAlpha('rebeccapurple', 0.25)).toBe('color-mix(in srgb, rebeccapurple 25%, transparent)')
  })
})

describe('createTheme with non-hex tokens', () => {
  it('derived translucent tokens never read NaN', () => {
    const t = createTheme({
      scheme: 'light',
      tokens: { primary: 'oklch(0.6 0.2 250)', on: 'rgb(20 20 30)', crit: 'tomato' },
      shadowColor: '#333',
    })
    const css = Object.values(themeCssVars(t)).join(' ')
    expect(css).not.toMatch(/NaN/)
    expect(t.cardHi).toMatch(/^rgba\(/)
    expect(t.glow).toBe('color-mix(in srgb, tomato 40%, transparent)')
  })
})
