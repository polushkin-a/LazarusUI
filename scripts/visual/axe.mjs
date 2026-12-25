#!/usr/bin/env node
// Checks every page of the docs site and of the demo with axe (WCAG 2.2 A and AA, and its best practices), in the light
// and the dark scheme. The docs pages hold the DOM components with all their examples, the demo both renderers.
//
//   DEMO_BASE_URL=/demo npm run pages:build && node scripts/visual/axe.mjs [apps/docs/dist] [part-of-a-route]
//
// BROWSER=firefox or webkit (Safari's engine) runs the same pages there; an error a page throws fails in any of them.
//
// Needs Playwright with that browser, see shoot.mjs. axe finds about half of what can be wrong: names, roles, contrast.
// What a key or a screen reader does is for the tests and for people.
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { LAUNCH, serve } from './serve.mjs'

const require = createRequire(import.meta.url)
const { [process.env.BROWSER ?? 'chromium']: engine } = require('playwright')
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')

const [dir = 'apps/docs/dist', only = ''] = process.argv.slice(2)
const DEMO = ['overview', 'theme', 'states', 'grid', 'controls', 'icons']

// What is so on purpose.
const EXPECTED = [
  // A page of examples shows the same component several times; so does the demo, once per renderer.
  { rule: 'landmark-unique' },
  // Named by its title alone; the rest of its text (a path, a count, what a tile shows) isn't part of the name.
  { rule: 'label-content-name-mismatch', html: /role="treeitem"|aria-roledescription="tile"/ },
]
const expected = (rule, html) => EXPECTED.some((e) => e.rule === rule && (!e.html || e.html.test(html)))

const { url, missing, close } = await serve(dir)
const browser = await engine.launch(LAUNCH)
/** rule → what it says and where */
const found = new Map()
let pages = 0
try {
  const page = await browser.newPage({ viewport: { width: 1400, height: 1000 }, reducedMotion: 'reduce' })
  page.on('pageerror', (e) => {
    const rule = found.get('page-error') ?? { impact: 'critical', help: 'The page throws an error', at: new Map() }
    found.set('page-error', rule)
    const at = rule.at.get(e.message) ?? { where: new Set(), why: undefined }
    at.where.add(page.url().slice(url.length))
    rule.at.set(e.message, at)
  })
  await page.goto(url)
  await page.waitForSelector('a[href^="#/"]')
  const routes = new Set(['#/'])
  for (const from of ['#/', '#/docs/getting-started', '#/components/button']) {
    await page.goto(`${url}/${from}`)
    await page.waitForTimeout(300)
    for (const href of await page.$$eval('a[href^="#/"]', (as) => as.map((a) => a.getAttribute('href'))))
      routes.add(href)
  }
  const all = [...routes, ...DEMO.map((id) => `demo/?page=${id}`)].filter((r) => r.includes(only))
  for (const colorScheme of ['light', 'dark'])
    for (const route of all) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
      await page.goto('about:blank')
      await page.goto(`${url}/${route}`)
      await page.waitForSelector('text=VesselUI', { timeout: 60_000 })
      await page.evaluate(() => document.fonts.ready)
      await page.waitForTimeout(400)
      await page.evaluate(AXE)
      const { violations } = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }))
      pages++
      for (const v of violations) {
        const nodes = v.nodes.filter((n) => !expected(v.id, n.html))
        if (!nodes.length) continue
        const rule = found.get(v.id) ?? { impact: v.impact, help: v.help, at: new Map() }
        found.set(v.id, rule)
        for (const n of nodes) {
          const key = n.html.slice(0, 160)
          const at = rule.at.get(key) ?? {
            where: new Set(),
            why: n.any[0]?.message ?? n.all[0]?.message ?? n.none[0]?.message,
          }
          at.where.add(`${route} ${colorScheme}`)
          rule.at.set(key, at)
        }
      }
    }
} finally {
  await browser.close()
  close()
}
for (const [id, { impact, help, at }] of found) {
  console.log(`\n${id} (${impact}): ${help}, ${at.size} places`)
  for (const [html, { where, why }] of [...at].slice(0, 12))
    console.log(
      `  ${html}\n    ${[...where].slice(0, 3).join(', ')}${where.size > 3 ? ` and ${where.size - 3} more` : ''}: ${why}`,
    )
}
console.log(`\n${pages} pages checked, ${found.size} rules broken`)
if (missing.length) console.log(`missing in the export: ${[...new Set(missing)].slice(0, 5).join(', ')}`)
if (!pages || found.size || missing.length) process.exitCode = 1
