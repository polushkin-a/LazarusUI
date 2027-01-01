// A component's page lists its CSS tokens: here every one the CSS reads is in some table, and every one in a table is read.
import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { getTheme, themeCssVars } from '@unspoken/vessel-ui-core'
import { expect, it } from 'vitest'

const ROOT = join(import.meta.dirname, '../../../..')
const read = (file: string) => readFileSync(join(ROOT, file), 'utf8')
const css = globSync('packages/web/src/**/*.css', { cwd: ROOT }).map(read).join('\n')

/** `--vsl-tabs-bg / -selected` is `--vsl-tabs-bg` and `--vsl-tabs-selected` (or, with any of its words, `-bg-selected`). */
const expand = (text: string): string[][] => {
  const [first = '', ...rest] = text.split(' / ')
  const words = first.slice(2).split('-')
  return [[first], ...rest.map((end) => words.map((_, i) => `--${words.slice(0, i + 1).join('-')}${end}`))]
}
const pages = globSync('apps/docs/src/content/*.ts', { cwd: ROOT })
  .filter((f) => !f.endsWith('.test.ts'))
  .map(read)
  .join('\n')
const listed = [...pages.matchAll(/'(--vsl-[a-z-]+(?: \/ -[a-z-]+)*)'/g)].flatMap(([, t = '']) => expand(t))
const guide = new Set(read('docs/customization.md').match(/--vsl-[a-z0-9-]+/g))

const colours = Object.keys(themeCssVars(getTheme('palenight', 'dark')))
const used = new Set([...css.matchAll(/var\(\s*(--vsl-[a-z0-9-]+)/g)].map(([, t = '']) => t))

it('every token the CSS reads is documented', () => {
  const known = new Set([...listed.flat(), ...guide, ...colours])
  // The library sets these itself, from `dir` and from the `width` of a Skeleton.
  for (const own of ['--vsl-dir', '--vsl-skeleton-shrink']) known.add(own)
  expect([...used].filter((t) => !known.has(t)).sort()).toEqual([])
})

it('every token in a table is read', () => {
  expect(listed.filter((names) => !names.some((t) => used.has(t))).map(([t]) => t)).toEqual([])
})
