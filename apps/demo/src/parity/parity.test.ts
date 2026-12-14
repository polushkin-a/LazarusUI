// The parity table's two columns (dom/parity.web.tsx, sections/parityNative.tsx) are kept as two files on purpose:
// each type-checks its specimens against its own package, which is how API drift between @lazarus-ui/web and
// @lazarus-ui/native shows up. This test keeps them line-for-line equal, apart from the platform words below.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8')
// Everything after the imports and the column's own Row wrapper: the specimens.
const specs = (src: string) => src.slice(src.indexOf('function Switchy'))

// The only differences allowed: the element that wraps a specimen, the export name, and how a bare text input
// reports its value (DOM `onChange` event vs RN `onChangeText`).
const toNative = (src: string) =>
  src
    .replace(/<div\b/g, '<View')
    .replace(/<\/div>/g, '</View>')
    .replace('DOM_SPECS', 'RN_SPECS')
    .replace('onChange={(e) => setV(e.target.value)}', 'onChangeText={setV}')

it('keeps the DOM and the RN parity columns in step', () => {
  expect(specs(read('sections/parityNative.tsx'))).toBe(toNative(specs(read('dom/parity.web.tsx'))))
})
