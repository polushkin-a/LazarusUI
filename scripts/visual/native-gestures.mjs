#!/usr/bin/env node
// The React Native grid under a real mouse, with the real gesture-handler and reanimated: the unit tests play its
// gestures through stand-ins, which can't tell that a drag breaks off. And the long tables. In the exported demo, in
// Chromium.
//
//   DEMO_BASE_URL=/demo npm run pages:build && node scripts/visual/native-gestures.mjs [apps/docs/dist]
//
// Needs Playwright with Chromium, see shoot.mjs.
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { LAUNCH, serve } from './serve.mjs'

const { chromium } = createRequire(import.meta.url)('playwright')
const site = await serve(process.argv[2] ?? resolve(import.meta.dirname, '../../apps/docs/dist'))
const browser = await chromium.launch(LAUNCH)
let failed = 0

/** Lifts the tile `name` near its end edge, takes it over the tile `over` in `steps` and looks who is on top there; then
 * lets go. */
async function carry(title, { name, over, steps, pause }) {
  const page = await browser.newPage({ viewport: { width: 1300, height: 1500 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(8000)
  try {
    await page.goto(`${site.url}/demo/?page=grid`)
    await page.getByRole('button', { name: 'Edit', exact: true }).click()
    const tile = (n) => page.getByRole('button', { name: n })
    const grip = async (n) => {
      const b = await tile(n).boundingBox()
      return [b.x + b.width * 0.85, b.y + b.height / 2]
    }
    const [from, to] = [await grip(name), await grip(over)]
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.waitForTimeout(700)
    for (let i = 1; i <= steps; i++) {
      await page.mouse.move(...[0, 1].map((k) => from[k] + ((to[k] - from[k]) * i) / steps))
      await page.waitForTimeout(pause)
    }
    await page.waitForTimeout(300)
    const held = await grip(name)
    assert.ok(Math.hypot(held[0] - to[0], held[1] - to[1]) < 12, `under the mouse: ${held}, not ${to}`)
    const top = await page.evaluate(
      ([x, y]) => document.elementFromPoint(x, y)?.closest('[aria-label]')?.getAttribute('aria-label'),
      to,
    )
    assert.match(top ?? '', name)
    await page.mouse.up()
    await page.waitForTimeout(700)
    const rest = await grip(name)
    assert.ok(Math.hypot(rest[0] - from[0], rest[1] - from[1]) > 30, 'dropped in another place')
    console.log(`ok    ${title}`)
  } catch (e) {
    failed++
    console.log(`FAIL  ${title}\n      ${(e.message ?? e).replaceAll('\n', '\n      ')}`)
  }
  await page.close()
}

/** Turns the wheel over the long tables of the demo, React DOM and React Native, then goes on with Tab. */
async function lines(title) {
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' })
  page.setDefaultTimeout(8000)
  try {
    await page.goto(`${site.url}/demo/?page=controls`)
    const tables = page.getByRole('table', { name: 'Frames' })
    await tables.nth(1).waitFor()
    for (const table of await tables.all()) {
      await table.scrollIntoViewIfNeeded()
      const { x, y, width } = await table.boundingBox()
      /** The rows drawn, and those in the lower part of the table, which is 240 high. */
      const rows = () =>
        table.getByRole('row').evaluateAll(
          (all, [from, to]) => {
            const n = (r) => Number(r.getAttribute('aria-rowindex')) - 1
            const at = (r) => r.getBoundingClientRect()
            const seen = all.filter((r) => at(r).bottom > from && at(r).top < to)
            return {
              drawn: all.length,
              seen: seen.map(n),
              covered: at(seen[0]).top <= from && at(seen.at(-1)).bottom >= to,
            }
          },
          [y + 60, y + 230],
        )
      await page.mouse.move(x + width / 2, y + 130)
      for (let last = 0, i = 0; i < 5; i++) {
        await page.mouse.wheel(0, 1500)
        await page.waitForTimeout(150)
        const now = await rows()
        assert.ok(now.covered && now.seen[0] > last && now.drawn < 60, JSON.stringify(now))
        last = now.seen[0]
      }
      const row = (await rows()).seen[1]
      await table.getByRole('button', { name: new RegExp(`^Frame ${row}\\b`) }).focus()
      for (let i = 0; i < 30; i++) await page.keyboard.press('Tab')
      const on = await page.evaluate(() =>
        document.activeElement.closest('[role=row], tr')?.getAttribute('aria-rowindex'),
      )
      assert.equal(Number(on) - 1, row + 30)
    }
    console.log(`ok    ${title}`)
  } catch (e) {
    failed++
    console.log(`FAIL  ${title}\n      ${(e.message ?? e).replaceAll('\n', '\n      ')}`)
  }
  await page.close()
}

try {
  const way = { name: /^Play/, over: /^Alerts/ }
  await Promise.all([
    carry('a tile goes over the next one, not under it', { ...way, steps: 12, pause: 40 }),
    carry('a tile keeps up with a fast mouse', { ...way, steps: 3, pause: 0 }),
    lines('a long table draws the rows in sight, and Tab goes from one to the next'),
  ])
} finally {
  await browser.close()
  site.close()
}
if (failed) process.exitCode = 1
