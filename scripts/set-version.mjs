#!/usr/bin/env node
// Sets one version for every workspace, and dates the "Unreleased" part of the changelog with it,
// leaving an empty one above for what comes next.
//   npm run version:set 0.2.0
import { execFileSync } from 'node:child_process'
import { globSync, readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const version = process.argv[2] ?? ''
if (!/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(version)) {
  console.error('Which version? For example: npm run version:set 0.2.0')
  process.exit(1)
}

const log = path.join(ROOT, 'CHANGELOG.md')
const text = readFileSync(log, 'utf8')
const dated = text.replace(
  /^## Unreleased$/m,
  `## Unreleased\n\n## ${version} (${new Date().toISOString().slice(0, 10)})`,
)
if (dated === text || /^## Unreleased\s*(?:^## |$(?![\s\S]))/m.test(text)) {
  console.error('CHANGELOG.md has nothing under "## Unreleased": say there what changes, then set the version.')
  process.exit(1)
}

for (const file of globSync('{packages,apps}/*/package.json', { cwd: ROOT })) {
  const at = path.join(ROOT, file)
  const pkg = JSON.parse(readFileSync(at, 'utf8'))
  pkg.version = version
  for (const name of Object.keys(pkg.dependencies ?? {}))
    if (name.startsWith('@vessel-ui/')) pkg.dependencies[name] = version
  writeFileSync(at, `${JSON.stringify(pkg, null, 2)}\n`)
}
writeFileSync(log, dated)
execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'], {
  cwd: ROOT,
  stdio: 'inherit',
})
console.log(`Every package is ${version}`)
