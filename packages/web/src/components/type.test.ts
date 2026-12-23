// The text rules of the stylesheets: the `Text` variants are core's TYPE, and all text follows the two size knobs.
import { readdirSync, readFileSync } from 'node:fs'
import { TYPE } from '@vessel-ui/core'
import { expect, it } from 'vitest'
import type { TextVariant } from './layout'

const dir = new URL('./', import.meta.url)
const css = (name: string) => readFileSync(new URL(name, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')
const files = readdirSync(dir).filter((f) => f.endsWith('.css'))

it('every Text variant draws the size, weight, tracking and face of its TYPE role', () => {
  const roles: Record<TextVariant, (typeof TYPE)[TextVariant]> = TYPE
  const sheet = css('layout.css')
  const base = /\.vsl-text \{([^}]*)\}/.exec(sheet)?.[1] ?? ''
  for (const [role, want] of Object.entries(roles)) {
    const own = new RegExp(`\\[data-variant="${role}"\\] \\{([^}]*)\\}`).exec(sheet)?.[1]
    if (role !== 'body') expect(own, role).toBeDefined()
    const get = (prop: string) =>
      [own ?? '', base].map((r) => new RegExp(`\\s${prop}: ([^;]+);`).exec(r)?.[1]).find((v) => v !== undefined)
    const size = Number.parseFloat(get('--_fs') ?? '')
    const mono = get('font-family')?.includes('mono')
    expect([role, size, get('font-weight'), mono]).toEqual([
      role,
      want.fontSize,
      want.fontWeight,
      want.fontFamily.startsWith('GeistMono'),
    ])
    // never left out: a caption inside a number would inherit the number's tracking
    expect(Number.parseFloat(get('letter-spacing') ?? '') * size, role).toBeCloseTo(want.letterSpacing)
  }
})

it('every font size follows --vsl-scale and --vsl-font-scale, and none is under 11 but the tree path', () => {
  const sizes = files.flatMap((f) =>
    [...css(f).matchAll(/(font-size|--_fs): ([^;]+);/g)].map((m) => [f, m[1], m[2]] as const),
  )
  expect(sizes.length).toBeGreaterThan(60)
  const px = sizes.filter(([, prop, v]) => prop === 'font-size' && /\dpx/.test(v))
  expect(px.filter(([, , v]) => !v.includes('--vsl-font-scale') || !v.includes('--vsl-scale'))).toEqual([])
  const small = sizes.filter(([, , v]) => Number.parseFloat(/([\d.]+)px/.exec(v)?.[1] ?? '99') < 11)
  expect(small.map(([f]) => f)).toEqual(['tree.css'])
})
