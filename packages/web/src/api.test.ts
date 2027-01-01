// The public API of the packages. Each entry lists its names one by one, so what an app can import changes only where a
// reviewer sees it: in the entry itself, or in the list of entries here.
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')

describe('entries', () => {
  it.each([
    ['core', ['.', './icons', './internal', './react']],
    ['web', ['.', './all-icons']],
    ['native', ['.', './grid', './vite/*']],
  ])('%s has these and no other', (name, entries) => {
    const { exports } = JSON.parse(read(`${name}/package.json`)) as { exports: Record<string, string> }
    expect(Object.keys(exports).filter((k) => k !== './package.json')).toEqual(entries)
  })
})

describe('an entry names what it exports', () => {
  // The generated icons and core as a whole (itself a list) are passed on.
  it.each([
    ['core/src/index.ts', ['./icons']],
    ['core/src/icons/index.ts', ['./paths', './paths-fill']],
    ['web/src/index.ts', ['@unspoken/vessel-ui-core']],
    ['native/src/index.ts', ['@unspoken/vessel-ui-core']],
    ['native/src/grid/index.ts', []],
  ])('%s', (file, passed) => {
    expect([...read(file).matchAll(/export \* from '([^']+)'/g)].map((m) => m[1])).toEqual(passed)
  })

  it('nothing internal comes out of the root of core', async () => {
    const root = Object.keys(await import('@unspoken/vessel-ui-core'))
    const internal = Object.keys(await import('@unspoken/vessel-ui-core/internal'))
    // Part of both: the public names that live in a file the renderers share.
    expect(internal.filter((n) => root.includes(n)).sort()).toEqual([
      'LABELS',
      'contrastRatio',
      'createToaster',
      'iconPath',
      'oklch',
      'registerIcons',
      'withAlpha',
    ])
  })
})
