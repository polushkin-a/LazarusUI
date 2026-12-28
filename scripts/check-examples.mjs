#!/usr/bin/env node
// Checks the types of every example of the docs: those of the site (apps/docs/src/content), which are strings that no
// compiler sees otherwise, and the `tsx` blocks of the guides (docs/*.md, the READMEs). A prop or an export that was
// renamed fails here.
//   npm run check:examples
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createFileSystemLayer } from 'typescript/fs'
import {
  DiagnosticCategory,
  flattenDiagnosticMessage,
  JsxEmit,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
} from 'typescript/sync'
import { runnerImport } from 'vite'
import { ts } from './typescript.mjs'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Never written: where the examples would be, so that they find the same packages as the site and the demo.
const DIR = { web: path.join(ROOT, 'apps/docs/src/__examples'), native: path.join(ROOT, 'apps/demo/src/__examples') }
const HOOKS = ['useState', 'useEffect', 'useMemo', 'useRef', 'useCallback']

/** Not strict: an example has no annotations (`useState(null)`, `({ name }) =>`). Its props are what counts. */
const options = {
  target: ScriptTarget.ES2022,
  module: ModuleKind.ESNext,
  moduleResolution: ModuleResolutionKind.Bundler,
  jsx: JsxEmit.ReactJSX,
  types: ['react'],
  strict: false,
  skipLibCheck: true,
  noEmit: true,
  allowArbitraryExtensions: true,
}

/** A program of files that are in memory only, over those of the disk. */
const programOf = (texts) =>
  ts.createSnapshot({
    fileSystem: createFileSystemLayer(texts),
    createPrograms: [{ rootFiles: texts.map(([file]) => file), compilerOptions: options }],
  }).operation.createdPrograms[0]

/** Every name a package exports, as an app sees it. */
function exportsOf(entry, dir) {
  const probe = path.join(dir, 'probe.ts')
  const program = programOf([[probe, `export * from '${entry}'`]])
  const { checker } = program.getProject()
  const names = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(probe))).map((s) => s.name)
  if (names.length < 5) throw new Error(`${entry}: only ${names.length} exports found`)
  return names
}

/** The site puts every export in scope; here the names the code uses, and neither imports nor declares, are imported. */
function withImports(code, entry, names) {
  const own = new Set([...code.matchAll(/^\s*(?:const|let|function|class|type|interface)\s+(\w+)/gm)].map((m) => m[1]))
  for (const [, list] of code.matchAll(/^import\s*(?:type\s*)?\{([^}]*)\}/gm))
    for (const name of list.split(',')) own.add(name.trim().split(/\s+/).at(-1))
  const used = (all) => all.filter((n) => !own.has(n) && new RegExp(`\\b${n}\\b`).test(code)).join(', ')
  const lead = `import { ${used(names)} } from '${entry}'; import { ${used(HOOKS)} } from 'react'; `
  // On the first line of the code, so that the lines of an error are those of the example.
  return (
    lead + (/^\s*</.test(code) ? `export const demo = (<>${code.trim().replace(/;$/, '')}</>)` : `${code}\nexport {}`)
  )
}

const { module } = await runnerImport(path.join(ROOT, 'apps/docs/src/content/index.ts'), { logLevel: 'error' })
const scope = {
  web: exportsOf('@vessel-ui/web', DIR.web),
  native: exportsOf('@vessel-ui/native', DIR.native),
}
const files = new Map()
for (const page of module.PAGES)
  for (const [i, demo] of page.demos.entries()) {
    const platform = page.platform ?? 'web'
    files.set(path.join(DIR[platform], `${page.slug}-${i}.tsx`), {
      text: withImports(demo.code, page.entry ?? `@vessel-ui/${platform}`, page.entry ? page.imports : scope[platform]),
      at: `${page.title}, “${demo.title}”`,
    })
  }

// What an example is held to: every name in it exists. An export (2305, 2614), a prop (2322 with that message), a key of
// an object (2353, 2561), and for the site, where an example is whole, the props that must be there (2739-2741) and the
// syntax. The rest (`useState('a')` given to a union) is the price of examples without annotations.
const NAMES = new Set([2305, 2614, 2724, 2353, 2561])
const WHOLE = new Set([2304, 2552, 2739, 2740, 2741])
const NO_PROP = /Property '[^']+' does not exist on type 'IntrinsicAttributes/
const matters = (d, part) =>
  NAMES.has(d.code) ||
  (d.code === 2322 && NO_PROP.test(flattenDiagnosticMessage(d, ' '))) ||
  (!part && (d.code < 2000 || WHOLE.has(d.code)) && d.category === DiagnosticCategory.Error)

for (const md of globSync(['docs/*.md', 'README.md', 'packages/*/README.md'], { cwd: ROOT })) {
  if (/MIGRATION/.test(md)) continue
  const text = readFileSync(path.join(ROOT, md), 'utf8')
  for (const block of text.matchAll(/^```tsx\n([\s\S]*?)^```/gm)) {
    const line = text.slice(0, block.index).split('\n').length
    // `GridView` is the React Native grid, which has an entry of its own.
    const grid = /<GridView/.test(block[1])
    const platform =
      grid || /@vessel-ui\/native|react-native/.test(block[1]) || md.includes('native') ? 'native' : 'web'
    const entry = grid ? '@vessel-ui/native/grid' : `@vessel-ui/${platform}`
    files.set(path.join(DIR[platform], `${md.replace(/\W/g, '-')}-${line}.tsx`), {
      text: withImports(block[1], entry, grid ? exportsOf(entry, DIR.native) : scope[platform]),
      at: `${md}:${line}`,
      part: true,
    })
  }
}

const program = programOf([...files].map(([file, { text }]) => [file, text]))
let errors = 0
for (const [file, { at, part }] of files)
  for (const d of [...program.getSyntacticDiagnostics(file), ...program.getSemanticDiagnostics(file)]) {
    if (!matters(d, part)) continue
    errors++
    console.error(`✖ ${at}, line ${d.startPosition.line + 1}: TS${d.code} ${flattenDiagnosticMessage(d, '\n  ')}`)
  }
console.log(`${files.size} examples, ${errors} errors`)
process.exit(errors ? 1 : 0)
