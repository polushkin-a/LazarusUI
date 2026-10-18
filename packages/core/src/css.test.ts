import { expect, it } from 'vitest'
import { EASINGS, LAZARUS_CSS } from './css'

it('ships fonts, easings and every keyframe in one stylesheet', () => {
  expect(EASINGS['--sp-fast']).toMatch(/^linear\(0, .*, 1\)$/)
  expect(LAZARUS_CSS).toContain('--font-mono:')
  for (const k of ['lzAlert', 'lzEq', 'lzWave', 'lzMarq', 'lzMorph', 'lzArrowIn']) expect(LAZARUS_CSS).toContain(k)
})
