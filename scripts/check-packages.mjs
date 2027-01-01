// Uses the built packages (npm run build) the way an app does: packs them, unpacks the tarballs into a small project
// and imports every entry from there.
//   node scripts/check-packages.mjs [--keep]
// 1. TypeScript finds the types of every entry, with the resolution of bundlers and with that of Node.
// 2. Vite builds an app with all of @unspoken/vessel-ui, and one with a single component, which takes in little else.
// 3. Every package a build imports is one it asks for, and it asks for no other.
// 4. Node runs @unspoken/vessel-ui-core as it is, and a server that Vite has bundled with @unspoken/vessel-ui.
import { execFileSync } from 'node:child_process'
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { build } from 'vite'
import { command, npm, PACKAGES, ROOT } from './run.mjs'
import { importsOf } from './typescript.mjs'

// Inside node_modules: React and the other peers are found further up, the packages right here.
const APP = path.join(ROOT, 'node_modules/.cache/vessel-ui-app')
const run = (cmd, args) => execFileSync(cmd, args, { cwd: APP, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] })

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
    for (const { name: id } of importsOf(path.join(dir, file), readFileSync(path.join(dir, file), 'utf8')))
      if (!id.startsWith('.')) used.add(id.split('/', id.startsWith('@') ? 2 : 1).join('/'))
  const missing = [...used].filter((d) => !asked.includes(d))
  const idle = asked.filter((d) => !used.has(d) && !UNSEEN.includes(d))
  if (missing.length || idle.length)
    throw new Error(`${name}: imports [${missing}] without asking for it, asks for [${idle}] without a use`)
}

const entries = []
for (const [folder, name] of Object.entries(PACKAGES)) {
  const dist = path.join(ROOT, 'packages', folder, 'dist')
  const [{ filename, size, entryCount }] = JSON.parse(run(...npm('pack', dist, '--json', '--silent')))
  const at = path.join(APP, 'node_modules', name)
  mkdirSync(at, { recursive: true })
  // By relative paths: a tar that isn't of Windows takes `C:` for the name of a computer.
  run('tar', ['-xzf', filename, '-C', `node_modules/${name}`, '--strip-components=1'])
  console.log(`${name}: ${entryCount} files, ${Math.round(size / 1024)} kB packed`)
  checkDependencies(name, at)

  const { exports } = JSON.parse(readFileSync(path.join(at, 'package.json'), 'utf8'))
  for (const [key, target] of Object.entries(exports)) {
    if (!target?.types) continue
    entries.push(`${name}${key.slice(1)}`)
  }
}

const importAll = (ids) =>
  `${ids.map((id, i) => `import * as m${i} from '${id}'`).join('\n')}\nexport const all = [${ids.map((_, i) => `m${i}`)}]\n`
writeFileSync(path.join(APP, 'all.ts'), importAll(entries))
writeFileSync(path.join(APP, 'web.ts'), importAll(entries.filter((id) => `${id}/`.startsWith(`${PACKAGES.web}/`))))
// By its file, which no app can import: what a component weighs on its own.
writeFileSync(
  path.join(APP, 'one.ts'),
  "export { Button } from './node_modules/@unspoken/vessel-ui/components/buttons.js'\n",
)
writeFileSync(path.join(APP, 'root.ts'), "export { Button } from '@unspoken/vessel-ui'\n")
writeFileSync(
  path.join(APP, 'use.tsx'),
  `import { Button as NativeButton, Table as NativeTable } from '@unspoken/vessel-ui-native'
import { Button, Table } from '@unspoken/vessel-ui'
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
    run(...command('typescript', 'tsc', ['-p', config]))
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

// The setting of docs/getting-started.md for a server and for tests: Vite takes the packages in, and Node runs what it made.
writeFileSync(
  path.join(APP, 'server.tsx'),
  `import { Button, DatePicker, getTheme, VesselProvider } from '@unspoken/vessel-ui'
import { renderToString } from 'react-dom/server'
console.log(renderToString(<VesselProvider theme={getTheme('oceanic', 'light')}><Button>Save</Button><DatePicker /></VesselProvider>))
`,
)
await build({
  root: APP,
  configFile: false,
  logLevel: 'error',
  ssr: { noExternal: [/@unspoken\/vessel-ui/] },
  build: { ssr: 'server.tsx', outDir: 'server' },
})
const html = run(process.execPath, ['server/server.js'])
if (!/class="[^"]*vsl-button/.test(html)) throw new Error(`A server draws no button: ${html}`)
console.log(`server: ${html.length} characters of HTML`)

console.log(
  run(process.execPath, [
    '-e',
    "import('@unspoken/vessel-ui-core').then((c) => console.log('node:', c.getTheme('oceanic', 'light').primary))",
  ]).trim(),
)
if (!process.argv.includes('--keep')) rmSync(APP, { recursive: true, force: true })
