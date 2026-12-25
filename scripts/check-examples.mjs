#!/usr/bin/env node
// Checks the types of every example of the docs: those of the site (apps/docs/src/content), which are strings that no
// compiler sees otherwise, and the `tsx` blocks of the guides (docs/*.md, the READMEs). A prop or an export that was
// renamed fails here.
//   npm run check:examples
import { globSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { runnerImport } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Never written: where the examples would be, so that they find the same packages as the site and the demo.
const DIR = { web: path.join(ROOT, 'apps/docs/src/__examples'), native: path.join(ROOT, 'apps/demo/src/__examples') }
const HOOKS = ['useState', 'useEffect', 'useMemo', 'useRef', 'useCallback']

/** Not strict: an example has no annotations (`useState(null)`, `({ name }) =>`). Its props are what counts. */
const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  types: ['react'],
  strict: false,
  skipLibCheck: true,
  noEmit: true,
  allowArbitraryExtensions: true,
}

const files = new Map()
const host = ts.createCompilerHost(options)
const { fileExists, readFile, getSourceFile } = host
host.fileExists = (f) => files.has(f) || fileExists(f)
host.readFile = (f) => files.get(f)?.text ?? readFile(f)
host.getSourceFile = (f, ...rest) =>
  files.has(f) ? ts.createSourceFile(f, files.get(f).text, rest[0], true) : getSourceFile(f, ...rest)

/** Every name a package exports, as an app sees it. */
function exportsOf(entry, dir) {
  const probe = path.join(dir, 'probe.ts')
  files.set(probe, { text: `export * from '${entry}'` })
  const program = ts.createProgram([probe], options, host)
  const checker = program.getTypeChecker()
  const names = checker.getExportsOfModule(checker.getSymbolAtLocation(program.getSourceFile(probe))).map((s) => s.name)
  files.delete(probe)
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
const matters = ({ code, category, messageText }, part) =>
  NAMES.has(code) ||
  (code === 2322 && NO_PROP.test(ts.flattenDiagnosticMessageText(messageText, ' '))) ||
  (!part && (code < 2000 || WHOLE.has(code)) && category === ts.DiagnosticCategory.Error)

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

const program = ts.createProgram([...files.keys()], options, host)
let errors = 0
for (const [file, { at, part }] of files) {
  const source = program.getSourceFile(file)
  for (const d of [...program.getSyntacticDiagnostics(source), ...program.getSemanticDiagnostics(source)]) {
    if (!matters(d, part)) continue
    errors++
    const { line } = source.getLineAndCharacterOfPosition(d.start)
    console.error(`✖ ${at}, line ${line + 1}: TS${d.code} ${ts.flattenDiagnosticMessageText(d.messageText, '\n  ')}`)
  }
}
console.log(`${files.size} examples, ${errors} errors`)
process.exit(errors ? 1 : 0)
