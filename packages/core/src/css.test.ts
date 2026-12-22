import { expect, it } from 'vitest'
import { EASINGS, LAZARUS_CSS } from './css'

it('ships fonts, easings and every keyframe in one stylesheet', () => {
  expect(EASINGS['--sp-fast']).toMatch(/^linear\(0, .*, 1\)$/)
  expect(LAZARUS_CSS).toContain('--font-mono:')
  for (const k of ['lzAlert', 'lzWave', 'lzMorphBtn', 'lzArrowIn']) expect(LAZARUS_CSS).toContain(k)
})

it('Reduce Motion: the alert ring holds still at its resting width', () => {
  const still =
    /@media \(prefers-reduced-motion: reduce\) \{ @keyframes lzAlert \{ 0%, 100% \{ box-shadow: 0 0 0 3px var\(--crit\); \} \} \}/
  expect(LAZARUS_CSS).toMatch(still)
})

it('every font alias covers Latin, extended Latin and Cyrillic, each from a file of its own', () => {
  const faces = LAZARUS_CSS.match(/@font-face \{[^}]*\}/g) ?? []
  for (const name of ['GeistMono_700Bold', 'Onest_400Regular', 'Onest_800ExtraBold']) {
    const own = faces.filter((f) => f.includes(`'${name}'`))
    const file = (range: string) => /url\('([^']+)'\)/.exec(own.find((f) => f.includes(range)) ?? '')?.[1]
    const files = [file('U+0000-00FF'), file('U+0100-02BA'), file('U+0400-045F')]
    expect(files.every(Boolean)).toBe(true)
    expect(new Set(files).size).toBe(3)
  }
})
