import { expect, it } from 'vitest'
import { EASINGS, LAZARUS_CSS } from './css'

it('ships fonts, easings and every keyframe in one stylesheet', () => {
  expect(EASINGS['--sp-fast']).toMatch(/^linear\(0, .*, 1\)$/)
  expect(LAZARUS_CSS).toContain('--font-mono:')
  for (const k of ['lzAlert', 'lzEq', 'lzWave', 'lzMarq', 'lzMorph', 'lzArrowIn']) expect(LAZARUS_CSS).toContain(k)
})

it('Reduce Motion: the alert ring holds still at its resting width', () => {
  const still =
    /@media \(prefers-reduced-motion: reduce\) \{ @keyframes lzAlert \{ 0%, 100% \{ box-shadow: 0 0 0 3px var\(--crit\); \} \} \}/
  expect(LAZARUS_CSS).toMatch(still)
})
