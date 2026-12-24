#!/usr/bin/env node
// Publishes the built packages (npm run build) to npm. Without --publish it only shows what would go out.
//   node scripts/publish-packages.mjs [--publish] [--notes <file>]
// --notes writes the changelog's text of this version to a file, for the GitHub release.
import { spawnSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
const publish = args.includes('--publish')
const notes = args.includes('--notes') ? args[args.indexOf('--notes') + 1] : null
const fail = (why) => {
  console.error(`✖ ${why}`)
  process.exit(1)
}

// core first: the other two ask for exactly its version.
const packages = ['core', 'web', 'native'].map((dir) => {
  const dist = path.join(ROOT, 'packages', dir, 'dist')
  return { dist, ...JSON.parse(readFileSync(path.join(dist, 'package.json'), 'utf8')) }
})
const { version } = packages[0]
for (const p of packages) {
  const source = JSON.parse(readFileSync(path.join(p.dist, '../package.json'), 'utf8'))
  if (p.version !== source.version)
    fail(`${p.name}: the build is ${p.version}, the source ${source.version}. Build again.`)
  if (p.version !== version) fail(`${p.name} is ${p.version}, ${packages[0].name} is ${version}`)
  const core = p.dependencies?.['@vessel-ui/core']
  if (core && core !== version) fail(`${p.name} asks for @vessel-ui/core ${core}, not ${version}`)
}

const parts = readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').split(/^## /m)
const part = parts.find((s) => s.startsWith(`${version} (`))
// Before the version is set, a look at what would go out is still useful.
if (!part && publish) fail(`CHANGELOG.md has no part for ${version}: npm run version:set ${version}`)
if (notes) writeFileSync(notes, part ? part.slice(part.indexOf('\n')).trim() : '')

/** Is this very version on npm? Only its "not found" means no: a network error must not look like one. */
function onNpm(name) {
  const r = spawnSync('npm', ['view', `${name}@${version}`, 'version', '--json'], { encoding: 'utf8' })
  if (r.status === 0) return r.stdout.trim() !== ''
  if (/E404/.test(r.stdout + r.stderr)) return false
  return fail(`npm view ${name}: ${r.stderr}`)
}

const tag = version.includes('-') ? 'next' : 'latest'
for (const { name, dist } of packages) {
  if (onNpm(name)) {
    console.log(`${name}@${version} is on npm already`)
    continue
  }
  const flags = publish ? (process.env.GITHUB_ACTIONS ? ['--provenance'] : []) : ['--dry-run']
  console.log(`${publish ? 'Publishing' : 'Would publish'} ${name}@${version} as ${tag}`)
  const { status } = spawnSync('npm', ['publish', dist, '--access', 'public', '--tag', tag, ...flags], {
    stdio: 'inherit',
  })
  if (status !== 0) fail(`${name} did not go out. Those before it did: run this again to go on from here.`)
}
