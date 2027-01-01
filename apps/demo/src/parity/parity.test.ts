// The parity table's two columns (dom/parity.web.tsx, sections/parityNative.tsx) are kept as two files on purpose:
// each type-checks its specimens against its own package, which is how API drift between @unspoken/vessel-ui and
// @unspoken/vessel-ui-native shows up. This test keeps them line-for-line equal, apart from the platform words below.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'

const read = (f: string) => readFileSync(join(__dirname, '..', f), 'utf8')
// Everything after the imports and the column's own Row wrapper: the specimens.
const specs = (src: string, from: string) => src.slice(src.indexOf(from))

// The only differences allowed: the element that wraps a specimen, the export name, how a bare text input reports its
// value (DOM `onChange` event vs RN `onChangeText`), and the name of a `Check`: a control in the DOM, a picture in RN,
// where the row around it is the control.
const toNative = (src: string) =>
  src
    .replace(/<div\b/g, '<View')
    .replace(/<\/div>/g, '</View>')
    .replace(/<Check aria-label="\w+"/g, '<Check')
    .replace('DOM_SPECS', 'RN_SPECS')
    .replace('onChange={(e) => setV(e.target.value)}', 'onChangeText={setV}')

it.each([
  ['dom/parity.web.tsx', 'sections/parityNative.tsx', 'function Switchy'],
  ['dom/basics.web.tsx', 'sections/basicsNative.tsx', 'export const BASICS'],
  ['dom/overlays.web.tsx', 'sections/overlaysNative.tsx', 'const toaster'],
  ['dom/pickers.web.tsx', 'sections/pickersNative.tsx', 'const euro'],
  ['dom/table.web.tsx', 'sections/tableNative.tsx', 'type Photo'],
])('%s and %s show the same specimens', (dom, native, from) => {
  const src = read(dom)
  expect(src).toContain(from)
  expect(specs(read(native), from)).toBe(toNative(specs(src, from)))
})
