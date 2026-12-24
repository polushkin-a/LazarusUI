// Uses the built packages (npm run build) the way an app does: packs them, unpacks the tarballs into a small project
// and imports every entry from there.
//   node scripts/check-packages.mjs [--keep]
// 1. TypeScript finds the types of every entry, with the resolution of bundlers and with that of Node.
// 2. Vite builds an app with all of @vessel-ui/web, and one with a single component from either of its entries, which
//    takes in little else.
// 3. Every package a build imports is one it asks for, and it asks for no other.
// 4. Node runs @vessel-ui/core as it is.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import ts from 'typescript'
import { build } from 'vite'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
// Inside node_modules: React and the other peers are found further up, @vessel-ui right here.
const APP = path.join(ROOT, 'node_modules/.cache/vessel-ui-app')
const run = (cmd, args, cwd = APP) =>
  execFileSync(cmd, args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

rmSync(APP, { recursive: true, force: true })
mkdirSync(APP, { recursive: true })
writeFileSync(path.join(APP, 'package.json'), '{ "name": "app", "private": true, "type": "module" }\n')

// Asked for without an import: what react-native-reanimated needs, and what stands in for react-native on the web.
const UNSEEN = ['react-native-worklets', 'react-native-web', 'react-dom']
function checkDependencies(name, dir) {
  const { dependencies, peerDependencies } = JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8'))
  const asked = Object.keys({ ...dependencies, ...peerDependencies })
  const used = new Set()
  for (const file of readdirSync(dir, { recursive: true }).filter((f) => f.endsWith('.js') && !f.startsWith('vite')))
    for (const { fileName } of ts.preProcessFile(readFileSync(path.join(dir, file), 'utf8'), true, true).importedFiles)
      if (!fileName.startsWith('.')) used.add(fileName.split('/', fileName.startsWith('@') ? 2 : 1).join('/'))
  const missing = [...used].filter((d) => !asked.includes(d))
  const idle = asked.filter((d) => !used.has(d) && !UNSEEN.includes(d))
  if (missing.length || idle.length)
    throw new Error(`@vessel-ui/${name}: imports [${missing}] without asking for it, asks for [${idle}] without a use`)
}

const entries = []
for (const name of ['core', 'web', 'native']) {
  const dist = path.join(ROOT, 'packages', name, 'dist')
  const [{ filename, size, entryCount }] = JSON.parse(run('npm', ['pack', dist, '--json', '--silent']))
  const at = path.join(APP, 'node_modules/@vessel-ui', name)
  mkdirSync(at, { recursive: true })
  run('tar', ['-xzf', filename, '-C', at, '--strip-components=1'])
  console.log(`@vessel-ui/${name}: ${entryCount} files, ${Math.round(size / 1024)} kB packed`)
  checkDependencies(name, at)

  const { exports } = JSON.parse(readFileSync(path.join(at, 'package.json'), 'utf8'))
  for (const [key, target] of Object.entries(exports)) {
    if (!target?.types) continue
    const id = (sub) => `@vessel-ui/${name}${sub.slice(1)}`
    if (!key.includes('*')) entries.push(id(key))
    else
      for (const file of readdirSync(path.join(at, path.dirname(target.default)))) {
        const sub = key.replace('*', file.replace(/\.js$/, ''))
        // An entry of its own, a hidden one or no module.
        if (file.endsWith('.js') && !(sub in exports) && file !== 'index.js') entries.push(id(sub))
      }
  }
}

const importAll = (ids) =>
  `${ids.map((id, i) => `import * as m${i} from '${id}'`).join('\n')}\nexport const all = [${ids.map((_, i) => `m${i}`)}]\n`
writeFileSync(path.join(APP, 'all.ts'), importAll(entries))
writeFileSync(path.join(APP, 'web.ts'), importAll(entries.filter((id) => id.startsWith('@vessel-ui/web'))))
writeFileSync(path.join(APP, 'one.ts'), "export { Button } from '@vessel-ui/web/buttons'\n")
writeFileSync(path.join(APP, 'root.ts'), "export { Button } from '@vessel-ui/web'\n")
writeFileSync(
  path.join(APP, 'use.tsx'),
  `import { Button as NativeButton, Table as NativeTable } from '@vessel-ui/native'
import { Button, Table } from '@vessel-ui/web'
export const web = <Table columns={[{ key: 'name', title: 'Name' }]} rows={[{ id: '1', name: 'One' }]} pageSize={10} />
export const native = <NativeTable columns={[]} rows={[]} dense />
// @ts-expect-error the types are there: a button has no such prop
export const wrong = <Button colour="red">Save</Button>
// @ts-expect-error
export const wrongToo = <NativeButton colour="red">Save</NativeButton>
`,
)
for (const [module, moduleResolution] of [
  ['ESNext', 'Bundler'],
  ['NodeNext', 'NodeNext'],
]) {
  const config = `tsconfig.${moduleResolution}.json`
  const compilerOptions = {
    ...{ module, moduleResolution, target: 'ES2022', lib: ['ES2022', 'DOM', 'DOM.Iterable'], jsx: 'react-jsx' },
    ...{ strict: true, noEmit: true, skipLibCheck: true },
  }
  writeFileSync(path.join(APP, config), JSON.stringify({ compilerOptions, files: ['all.ts', 'use.tsx'] }))
  try {
    run('npx', ['tsc', '-p', config])
  } catch (e) {
    console.error(e.stdout)
    process.exit(1)
  }
  console.log(`types: ${entries.length} entries, ${moduleResolution} resolution`)
}

const sizes = {}
const modules = {}
for (const entry of ['web', 'root', 'one']) {
  const { output } = (
    await build({
      root: APP,
      configFile: false,
      logLevel: 'error',
      build: {
        write: false,
        lib: { entry: path.join(APP, `${entry}.ts`), formats: ['es'] },
        rollupOptions: { external: /^react/ },
      },
    })
  ).at(0)
  const size = (ext) =>
    output.filter((f) => f.fileName.endsWith(ext)).reduce((n, f) => n + (f.code ?? f.source).length, 0)
  sizes[entry] = { js: size('.js'), css: size('.css') }
  modules[entry] = output.flatMap((f) => Object.keys(f.modules ?? {}))
  console.log(
    `vite, ${entry}: ${Math.round(sizes[entry].js / 1024)} kB of JS, ${Math.round(sizes[entry].css / 1024)} kB of CSS`,
  )
}
if (!sizes.web.css) throw new Error('The build has no CSS')
// The import most apps write. It takes the component and what that needs, not the package or its whole icon set.
if (sizes.root.js > sizes.one.js * 1.2) throw new Error('A component from the root entry takes in more than it needs')
if (!modules.web.some((id) => id.endsWith('all-icons.js'))) throw new Error('all-icons registers nothing')

console.log(
  run('node', [
    '-e',
    "import('@vessel-ui/core').then((c) => console.log('node:', c.getTheme('oceanic', 'light').primary))",
  ]).trim(),
)
if (!process.argv.includes('--keep')) rmSync(APP, { recursive: true, force: true })
