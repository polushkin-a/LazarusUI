// Builds the packages for npm: packages/<name>/dist is a folder to publish — ES modules, type declarations, the CSS
// next to the components that import it, and a package.json of its own. The workspace itself keeps using the sources.
//   npm run build            # core, web and native
//   node scripts/check-packages.mjs   # then: are they usable from an app?
// `tsc` writes one module per source file, so an app takes in only what it imports. It leaves relative imports as they
// are written (`./system`); bundlers accept that but Node and strict type checks don't, so the script spells them out.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const LICENCES = ['LICENSE', 'NOTICE', 'README.md']
const TESTS = /\.test\.tsx?$|^test-setup\.ts$/

const files = (dir) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => path.join(f.parentPath, f.name))

const fail = (diagnostics) => {
  if (!diagnostics.length) return
  console.error(
    ts.formatDiagnosticsWithColorAndContext(diagnostics, {
      getCurrentDirectory: () => ROOT,
      getCanonicalFileName: (f) => f,
      getNewLine: () => '\n',
    }),
  )
  process.exit(1)
}

/** Sources → .js and .d.ts. The types of core come from its build: its sources lie outside of this package. */
function compile(dir, dist) {
  const core = path.join(ROOT, 'packages/core/dist')
  const config = ts.parseJsonConfigFileContent(
    {
      extends: './tsconfig.json',
      compilerOptions: {
        noEmit: false,
        declaration: true,
        rootDir: 'src',
        outDir: dist,
        paths:
          dist === core ? {} : { '@vessel-ui/core': [`${core}/index.d.ts`], '@vessel-ui/core/*': [`${core}/*.d.ts`] },
      },
    },
    ts.sys,
    dir,
  )
  const sources = config.fileNames.filter((f) => !TESTS.test(path.basename(f)))
  const program = ts.createProgram(sources, config.options)
  const { diagnostics } = program.emit()
  fail([...config.errors, ...ts.getPreEmitDiagnostics(program), ...diagnostics])
}

/** './system' → './system.js', './icons' → './icons/index.js'. */
function spellOut(file) {
  const full = (spec) => {
    const at = path.resolve(path.dirname(file), spec)
    if (existsSync(at) && statSync(at).isFile()) return spec
    if (existsSync(`${at}.js`)) return `${spec}.js`
    if (existsSync(path.join(at, 'index.js'))) return `${spec.replace(/\/$/, '')}/index.js`
    throw new Error(`${path.relative(ROOT, file)}: nothing at '${spec}'`)
  }
  const read = readFileSync(file, 'utf8')
  // Types don't need the CSS, and an app may not have declared such imports.
  const text = file.endsWith('.d.ts') ? read.replace(/^import '[^']+\.css';\n/gm, '') : read
  // The compiler finds the imports, so text that only looks like one is left alone.
  const found = ts.preProcessFile(text, true, true).importedFiles.filter((f) => /^\.\.?(\/|$)/.test(f.fileName))
  let out = text
  for (const { pos, fileName } of found.sort((a, b) => b.pos - a.pos)) {
    // `pos` is that of the quote
    const at = out.indexOf(fileName, pos)
    out = out.slice(0, at) + full(fileName) + out.slice(at + fileName.length)
  }
  if (out !== read) writeFileSync(file, out)
}

/** './src/theme.tsx' → './theme.js' with its types. */
function entry(target) {
  if (target === null || !/^\.\/src\/.*\.tsx?$/.test(target)) return target
  const to = target.replace('./src/', './').replace(/\.tsx?$/, '')
  return { types: `${to}.d.ts`, default: `${to}.js` }
}

function manifest(source) {
  const { private: _, scripts: __, devDependencies: ___, files: ____, main, exports, sideEffects, ...rest } = source
  const built = (f) => f.replace(/^(\.\/)?src\//, './').replace(/\.tsx?$/, '.js')
  return {
    ...rest,
    type: 'module',
    main: built(main),
    types: built(main).replace(/\.js$/, '.d.ts'),
    ...(sideEffects === undefined
      ? {}
      : { sideEffects: Array.isArray(sideEffects) ? sideEffects.map(built) : sideEffects }),
    exports: Object.fromEntries(
      Object.entries(exports)
        // there are no tests in the build to hide
        .filter(([key]) => !key.endsWith('.test'))
        .map(([key, target]) => [key, entry(target)]),
    ),
    publishConfig: { access: 'public' },
  }
}

for (const name of ['core', 'web', 'native']) {
  const dir = path.join(ROOT, 'packages', name)
  const dist = path.join(dir, 'dist')
  rmSync(dist, { recursive: true, force: true })
  mkdirSync(dist)
  compile(dir, dist)
  for (const file of files(path.join(dir, 'src')).filter((f) => f.endsWith('.css')))
    cpSync(file, path.join(dist, path.relative(path.join(dir, 'src'), file)))
  for (const file of files(dist).filter((f) => /\.(js|d\.ts)$/.test(f))) spellOut(file)
  // Stand-ins for a Vite build with react-native-web; what the tests of this repository need stays here.
  if (name === 'native')
    for (const file of readdirSync(path.join(dir, 'vite')).filter((f) => f.endsWith('.js') && f !== 'testSetup.js'))
      cpSync(path.join(dir, 'vite', file), path.join(dist, 'vite', file))
  for (const file of LICENCES) if (existsSync(path.join(dir, file))) cpSync(path.join(dir, file), path.join(dist, file))
  const source = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))
  writeFileSync(path.join(dist, 'package.json'), `${JSON.stringify(manifest(source), null, 2)}\n`)
  console.log(`${source.name}: ${files(dist).length} files → ${path.relative(ROOT, dist)}`)
}
