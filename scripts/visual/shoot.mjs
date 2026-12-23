#!/usr/bin/env node
// Shoots every page of the demo (`?page=<id>`, both schemes) to one full-page PNG each, for compare.mjs.
//
//   node scripts/visual/shoot.mjs <exported-demo-dir> <out-dir> [page-id-prefix]
//
// Export the demo first: npm run export:web --workspace @vessel-ui/demo (→ apps/demo/dist). Needs Playwright with
// Chromium, found through Node's require path: the cloud sessions set NODE_PATH to the global install; locally run
// `npm i -g playwright && npx playwright install chromium` and then `NODE_PATH=$(npm root -g) node scripts/visual/…`.
// Animations are frozen and motion reduced, so the same build shoots the same pixels.
import { mkdirSync, readFile, existsSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { extname, join, resolve, sep } from 'node:path'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')

const [dir, outDir, only = ''] = process.argv.slice(2)
if (!dir || !outDir) {
  console.error('usage: shoot.mjs <exported-demo-dir> <out-dir> [page-id-prefix]')
  process.exit(2)
}
mkdirSync(outDir, { recursive: true })

const TYPES = {
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.html': 'text/html',
  '.png': 'image/png',
  '.ttf': 'font/ttf',
}
// The export is a single-page app: a route (a path with no extension) is index.html; a missing asset is a 404, so a
// broken font or image path fails the shoot. Served on loopback only, never a file outside the export.
const root = resolve(dir)
const INDEX = join(root, 'index.html')
/** The file a request path serves, or null (a 404). */
const fileFor = (url = '/') => {
  let path
  try {
    path = decodeURIComponent(url.split('?')[0])
  } catch {
    return null
  }
  const f = resolve(root, `.${path}`)
  if (f !== root && !f.startsWith(root + sep)) return null
  if (existsSync(f) && !statSync(f).isDirectory()) return f
  return extname(path) ? null : INDEX
}
const missing = []
const server = createServer((q, r) => {
  const f = fileFor(q.url)
  if (!f) {
    missing.push(q.url)
    r.writeHead(404)
    r.end()
    return
  }
  readFile(f, (e, b) => {
    r.writeHead(e ? 404 : 200, { 'content-type': TYPES[extname(f)] ?? 'application/octet-stream' })
    r.end(e ? '' : b)
  })
})
await new Promise((ok) => server.listen(0, '127.0.0.1', ok))

// No transitions or caret; CSS animations are set to one fixed frame below.
const STILL = '*,*::before,*::after{transition:none!important;caret-color:transparent!important}'
// The page's clock is Playwright's: JS motion (Animated loops, timers) and Date.now() only move when told, so two
// shoots of one build see the same frame.
const T0 = Date.UTC(2026, 0, 1, 12)
// The demo's pages (apps/demo/App.tsx PAGES).
const PAGES = ['overview', 'theme', 'states', 'grid', 'controls', 'icons']

const browser = await chromium.launch()
try {
  // The demo scrolls inside the window, so the window is as tall as its longest page; a page that outgrows it fails.
  const page = await browser.newPage({ viewport: { width: 1400, height: 16000 }, reducedMotion: 'reduce' })
  const errors = []
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`))
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 300)))
  // Paused from the start: the page's time stands still while it loads (fonts come over the network in real time),
  // then moves exactly 2.5 s, so every animation is at the same phase on every shoot.
  await page.clock.install({ time: T0 })
  await page.clock.pauseAt(T0 + 1000)
  let shots = 0
  for (const id of PAGES.filter((p) => p.startsWith(only))) {
    for (const scheme of ['light', 'dark']) {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' })
      await page.goto(`http://127.0.0.1:${server.address().port}/?page=${id}`)
      await page.waitForSelector('text=VesselUI', { timeout: 60_000 })
      await page.evaluate(() => document.fonts.ready)
      await page.clock.runFor(2500)
      // Text a later render brings in (the DOM columns mount their font stylesheet) starts its own font loads: wait
      // for those too, or a shot can catch a face mid-swap.
      await page.waitForLoadState('networkidle')
      await page.evaluate(() => document.fonts.ready)
      await page.addStyleTag({ content: STILL })
      await page.evaluate(() => {
        for (const a of document.getAnimations()) {
          a.pause()
          a.currentTime = 0
        }
      })
      const cut = await page.evaluate(() =>
        Math.max(
          ...[...document.querySelectorAll('div')].map((e) =>
            e.clientHeight > 5000 ? e.scrollHeight - e.clientHeight : 0,
          ),
        ),
      )
      if (cut > 1) errors.push(`${id}: ${cut}px do not fit in the window, make it taller`)
      await page.screenshot({ path: join(outDir, `${id}-${scheme}.png`), fullPage: true })
      shots++
    }
  }
  console.log(`${shots} shots → ${outDir}`)
  if (!shots) errors.push(`no page starts with "${only}"`)
  for (const url of missing) errors.push(`missing in the export: ${url}`)
  // Only the page's own failures: an outside host (fonts, analytics) may be blocked where this runs.
  const real = errors.filter((e) => !/ERR_|Failed to load resource/.test(e))
  if (real.length) {
    console.error(real.slice(0, 20).join('\n'))
    process.exitCode = 1
  }
} finally {
  await browser.close()
  server.close()
}
