// The commands the scripts here start. On Windows `npm` and `npx` are batch files, which Node starts only through a
// shell, and a shell takes the arguments apart: so they are started by the JavaScript files behind them, everywhere.
import { existsSync, readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

/** The packages to publish by their folders, core first: the other two ask for exactly its version. */
export const PACKAGES = {
  core: '@unspoken/vessel-ui-core',
  web: '@unspoken/vessel-ui',
  native: '@unspoken/vessel-ui-native',
}

/** A path with forward slashes, as the compiler and the patterns here have them. */
export const posix = (file) => file.replaceAll('\\', '/')

/** npm: the one this script was started by (`npm run`), else the one that came with Node. */
function npmFile() {
  const node = path.dirname(process.execPath)
  const files = [
    process.env.npm_execpath ?? '',
    path.join(node, 'node_modules/npm/bin/npm-cli.js'),
    path.join(node, '../lib/node_modules/npm/bin/npm-cli.js'),
  ]
  const file = files.find((f) => /npm-cli\.[cm]?js$/.test(f) && existsSync(f))
  if (!file) throw new Error('npm was not found next to Node. Start this script with `npm run`.')
  return file
}

/** The file behind the command `name` of a package that is installed for `from`. */
function binFile(pkg, name, from) {
  const manifest = createRequire(path.join(from, 'package.json')).resolve(`${pkg}/package.json`)
  const { bin } = JSON.parse(readFileSync(manifest, 'utf8'))
  return path.join(path.dirname(manifest), typeof bin === 'string' ? bin : bin[name])
}

/** What to give `execFileSync` and `spawnSync` for npm: `execFileSync(...npm('pack', dir), options)`. */
export const npm = (...args) => [process.execPath, [npmFile(), ...args]]
/** …and for the command of a package, as `npx` would find it. */
export const command = (pkg, name, args, from = ROOT) => [process.execPath, [binFile(pkg, name, from), ...args]]
