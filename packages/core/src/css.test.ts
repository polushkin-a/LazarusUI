import { expect, it } from 'vitest'
import { EASINGS, FONTS_URL, VESSEL_CSS } from './css'
import { FONT } from './theme'

it('ships fonts, easings and every keyframe in one stylesheet', () => {
  expect(EASINGS['--vsl-sp-fast']).toMatch(/^linear\(0, .*, 1\)$/)
  expect(VESSEL_CSS).toContain('--vsl-font-mono:')
  for (const k of ['vslAlert', 'vslWave', 'vslMorphBtn', 'vslArrowIn']) expect(VESSEL_CSS).toContain(k)
})

it('the alert ring fades between a quarter and full; under Reduce Motion it is a double ring that holds still', () => {
  expect(VESSEL_CSS).toMatch(
    /@keyframes vslAlert \{ 0%, 100% \{ box-shadow: 0 0 0 2\.5px color-mix\(in srgb, var\(--vsl-crit\) 25%, transparent\); \} 50% \{ box-shadow: 0 0 0 2\.5px var\(--vsl-crit\); \} \}/,
  )
  const still =
    /@media \(prefers-reduced-motion: reduce\) \{ @keyframes vslAlert \{ 0%, 100% \{ box-shadow: 0 0 0 2\.5px var\(--vsl-crit\), 0 0 0 5px color-mix\(in srgb, var\(--vsl-crit\) 25%, transparent\); \} \} \}/
  expect(VESSEL_CSS).toMatch(still)
})

it('every font alias covers Latin, extended Latin and Cyrillic, each from a file of its own', () => {
  const faces = VESSEL_CSS.match(/@font-face \{[^}]*\}/g) ?? []
  for (const name of Object.values(FONT)) {
    const own = faces.filter((f) => f.includes(`'${name}'`))
    const file = (range: string) => /url\('([^']+)'\)/.exec(own.find((f) => f.includes(range)) ?? '')?.[1]
    const files = [file('U+0000-00FF'), file('U+0100-02BA'), file('U+0400-045F')]
    expect(files.every(Boolean)).toBe(true)
    expect(new Set(files).size).toBe(3)
    // the weight in the name is the weight drawn
    expect(own.every((f) => f.includes(`font-weight: ${/\d+/.exec(name)?.[0]};`))).toBe(true)
  }
})

it('the web fonts load every weight of both families', () => {
  expect(FONTS_URL.match(/:wght@100\.\.900/g)).toHaveLength(2)
})
