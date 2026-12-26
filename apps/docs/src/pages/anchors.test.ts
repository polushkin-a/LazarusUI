import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PAGES } from '../content'
import { anchorOf, siteLinks, slug, withHeadingIds } from './anchors'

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

describe('links of the guides', () => {
  it('a guide and a full address of the site are routes; the rest stays', () => {
    const at = (href: string) => /"(.*)"/.exec(siteLinks(`<a href="${href}">x</a>`))?.[1]
    expect(at('theming.md')).toBe('#/docs/theming')
    expect(at('https://polushkin-a.github.io/LazarusUI/#/components/button')).toBe('#/components/button')
    expect(['#fonts', 'https://example.com/a.md', '../LICENSE'].map(at)).toEqual([
      '#fonts',
      'https://example.com/a.md',
      '../LICENSE',
    ])
  })

  it('every one leads somewhere: on GitHub, and on the site', () => {
    const docs = new URL('../../../../docs/', import.meta.url)
    const dead: string[] = []
    for (const name of readdirSync(docs).filter((f) => f.endsWith('.md'))) {
      const text = readFileSync(new URL(name, docs), 'utf8')
      const ids = [...text.matchAll(/^#+ (.*)$/gm)].map(([, h = '']) => slug(h.replace(/`/g, '')))
      for (const [, to = ''] of text.matchAll(/\]\(([^)\s]+)\)/g)) {
        const page = /LazarusUI\/#\/components\/(.*)$/.exec(to)?.[1]
        const ok = page
          ? PAGES.some((p) => p.slug === page)
          : to.startsWith('#')
            ? ids.includes(to.slice(1))
            : to.startsWith('https:') || existsSync(new URL(to, docs))
        if (!ok) dead.push(`${name}: ${to}`)
      }
    }
    expect(dead).toEqual([])
  })
})
