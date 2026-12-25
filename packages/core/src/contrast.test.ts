import { describe, expect, it } from 'vitest'
import { contrastRatio, luminance } from './contrast'
import { genTokens, PALETTE_ORDER, type Tokens } from './palettes'

describe('contrastRatio', () => {
  it('matches the WCAG reference points', () => {
    expect(contrastRatio('#000', '#fff')).toBeCloseTo(21, 5)
    expect(contrastRatio('#777777', '#ffffff')).toBeCloseTo(4.48, 2)
    expect(contrastRatio('rgb(255, 255, 255)', '#ffffff')).toBe(1)
    expect(luminance('rgba(0,0,0,0.5)')).toBe(0)
  })

  it('rejects colours it cannot resolve', () => {
    expect(() => contrastRatio('hsl(200 50% 50%)', '#fff')).toThrow(/not an sRGB colour/)
  })
})

/** Text / surface pairs every palette must keep at WCAG AA (4.5:1) in both schemes. */
const PAIRS: [keyof Tokens, keyof Tokens][] = [
  ['on', 'bg'],
  ['on', 's1'],
  ['on', 's2'],
  ['on', 's3'],
  ['onVar', 'bg'],
  ['onVar', 's1'],
  ['onVar', 's2'],
  ['primary', 'bg'],
  ['primary', 's1'],
  ['tertiary', 'bg'],
  ['tertiary', 's1'],
  ['onPrimary', 'primary'],
  ['onPc', 'pc'],
  ['onTertiary', 'tertiary'],
  ['onTc', 'tc'],
  ['ok', 'okC'],
  ['warn', 'warnC'],
  ['crit', 'critC'],
  ['onStatus', 'ok'],
  ['onStatus', 'warn'],
  ['onStatus', 'crit'],
  ['ok', 'bg'],
  ['ok', 's1'],
  ['ok', 's2'],
  ['warn', 'bg'],
  ['warn', 's1'],
  ['warn', 's2'],
  ['crit', 'bg'],
  ['crit', 's1'],
  ['crit', 's2'],
]

describe('palette contrast (WCAG AA)', () => {
  for (const scheme of ['dark', 'light'] as const) {
    it(`keeps every text pair at 4.5:1 in all palettes, ${scheme}`, () => {
      const fails: string[] = []
      for (const name of PALETTE_ORDER) {
        const t = genTokens(name, scheme)
        for (const [fg, bg] of PAIRS) {
          const r = contrastRatio(t[fg], t[bg])
          if (r < 4.5) fails.push(`${name}: ${fg}/${bg} ${r.toFixed(2)}`)
        }
      }
      expect(fails).toEqual([])
    })
    it(`keeps the edge of a control at 3:1 on every surface it stands on, ${scheme}`, () => {
      const fails = PALETTE_ORDER.flatMap((name) => {
        const t = genTokens(name, scheme)
        return (['bg', 's1', 's2'] as const).filter((k) => contrastRatio(t.edge, t[k]) < 3).map((k) => `${name}: ${k}`)
      })
      expect(fails).toEqual([])
    })
  }
})
