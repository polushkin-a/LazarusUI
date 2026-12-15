import { describe, expect, it } from 'vitest'
import { anchorOf, slug, withHeadingIds } from './anchors'

describe('guide anchors', () => {
  it('headings get GitHub’s ids; a repeat is numbered', () => {
    expect(slug('Fonts & icons!')).toBe('fonts--icons')
    expect(withHeadingIds('<h2>Fonts</h2><p>x</p><h3>Use <code>t.on</code></h3><h2>Fonts</h2>')).toBe(
      '<h2 id="fonts">Fonts</h2><p>x</p><h3 id="use-ton">Use <code>t.on</code></h3><h2 id="fonts-1">Fonts</h2>',
    )
  })
  it('an in-page link names its heading; a route or another URL does not', () => {
    expect(anchorOf('#fonts')).toBe('fonts')
    expect(anchorOf('#/docs/theming')).toBeNull()
    expect(anchorOf('https://example.com/#x')).toBeNull()
    expect(anchorOf('#')).toBeNull()
    expect(anchorOf('#100%-width')).toBe('100%-width') // not an escape: kept, not thrown
    expect(anchorOf('#caf%C3%A9')).toBe('café')
  })
})
