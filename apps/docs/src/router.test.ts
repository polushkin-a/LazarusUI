import { describe, expect, it } from 'vitest'
import { anchorIn } from './router'

describe('anchorIn', () => {
  it('names the anchor after the path, if any', () => {
    expect(anchorIn('/#playground')).toBe('playground')
    expect(anchorIn('/docs/theming')).toBeNull()
    expect(anchorIn('/#')).toBeNull()
  })
})
