// The GitHub Pages site: the docs (apps/docs, relative base) at the root and the demo app (apps/demo) under demo/.
// Expo needs the demo's absolute URL prefix: DEMO_BASE_URL (default /LazarusUI/demo, the project Pages path).
//   node scripts/build-pages.mjs  →  apps/docs/dist (index.html, demo/index.html, …)
import { execFileSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'apps/docs/dist')
const base = process.env.DEMO_BASE_URL || '/LazarusUI/demo'
const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { cwd: root, stdio: 'inherit', ...opts })

run('npm', ['run', 'docs:build'])
run('npx', ['expo', 'export', '--platform', 'web', '--output-dir', join(out, 'demo')], {
  cwd: join(root, 'apps/demo'),
  env: { ...process.env, DEMO_BASE_URL: base },
})
if (!existsSync(join(out, 'demo/index.html'))) throw new Error('demo export wrote no index.html')
console.log(`pages: ${out} (demo at ${base}/)`)
