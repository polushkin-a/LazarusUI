#!/usr/bin/env node
// What only a browser can tell: which gesture is a scroll and which a drag, what stands over a modal dialog, who gets
// an Esc, what fits a narrow window. Real presses, touches and keys on a small page of the DOM components
// (gestures/page.tsx), in Chromium.
//
//   node scripts/visual/gestures.mjs [part-of-a-name]     (needs Playwright with Chromium, see shoot.mjs)
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import dates from './gestures/dates.mjs'
import tables from './gestures/table.mjs'
import { LAUNCH, serve } from './serve.mjs'

const root = resolve(import.meta.dirname, '../..')
const { chromium } = createRequire(import.meta.url)('playwright')
const docs = createRequire(join(root, 'apps/docs/package.json'))
const { build } = await import(docs.resolve('vite'))
const { default: react } = await import(docs.resolve('@vitejs/plugin-react'))

const only = process.argv[2] ?? ''
const outDir = mkdtempSync(join(tmpdir(), 'vessel-gestures-'))
await build({
  configFile: false,
  logLevel: 'warn',
  root: join(import.meta.dirname, 'gestures'),
  base: './',
  plugins: [react()],
  build: { outDir, emptyOutDir: true, chunkSizeWarningLimit: 5000 },
})
const site = await serve(outDir)
const browser = await chromium.launch(LAUNCH)

const PHONE = { viewport: { width: 390, height: 700 }, hasTouch: true, isMobile: true }
let ran = 0
let failed = 0

/** Opens a case and runs `steps` with what it needs to press, touch and read. */
async function check(name, which, options, steps) {
  if (!name.includes(only)) return
  const context = await browser.newContext({ reducedMotion: 'reduce', ...options })
  const page = await context.newPage()
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', (e) => errors.push(String(e)))
  try {
    await page.goto(`${site.url}/?case=${which}`)
    await page.waitForSelector('#out')
    const cdp = await context.newCDPSession(page)
    /** Fingers on the screen now, as `[[x, y], …]`; `[]` lifts them all. */
    const touch = (type, ...points) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y], id) => ({ x, y, id })) })
    const swipe = async (from, to, steps = 8) => {
      await touch('touchStart', from)
      for (let i = 1; i <= steps; i++) {
        await touch(
          'touchMove',
          [0, 1].map((k) => from[k] + ((to[k] - from[k]) * i) / steps),
        )
        await page.waitForTimeout(16)
      }
      await touch('touchEnd')
      await page.waitForTimeout(250)
    }
    const out = async () => JSON.parse(await page.textContent('#out'))
    const middle = async (selector, dx = 0) => {
      const b = await page.locator(selector).first().boundingBox()
      return [b.x + b.width / 2 + dx, b.y + b.height / 2]
    }
    const scrolled = () => page.evaluate(() => window.scrollY)
    await steps({ page, touch, swipe, out, middle, scrolled })
    assert.deepEqual(errors, [])
    console.log(`ok    ${name}`)
  } catch (e) {
    failed++
    console.log(`FAIL  ${name}\n      ${[...errors, e.message ?? e].join('\n').replaceAll('\n', '\n      ')}`)
  }
  ran++
  await context.close()
}

try {
  await check('a finger that scrolls over a slider leaves its value', 'Sliders', PHONE, async (t) => {
    for (const track of ['#slider .vsl-slider__track', '#fader .vsl-fader__track']) {
      const [x, y] = await t.middle(track, 100)
      await t.swipe([x, y + 0], [x, y - 60])
    }
    const { slider, fader } = await t.out()
    assert.deepEqual([slider, fader], [50, 50])
    assert.ok((await t.scrolled()) > 0, 'the page scrolled')
  })

  await check('a finger along a slider moves it, and the page stays', 'Sliders', PHONE, async (t) => {
    const [x, y] = await t.middle('#slider .vsl-slider__track')
    await t.swipe([x, y], [x + 80, y])
    const { slider, ends } = await t.out()
    assert.ok(slider > 60, `moved to ${slider}`)
    assert.deepEqual([ends, await t.scrolled()], [1, 0])
  })

  await check('a second finger does not pull the slider', 'Sliders', PHONE, async (t) => {
    const [x, y] = await t.middle('#slider .vsl-slider__track')
    await t.touch('touchStart', [x, y])
    await t.touch('touchMove', [x + 20, y])
    await t.touch('touchMove', [x + 40, y])
    await t.page.waitForTimeout(100)
    const { slider } = await t.out()
    await t.touch('touchStart', [x + 40, y], [x - 120, y])
    await t.touch('touchMove', [x + 40, y], [x - 100, y])
    await t.page.waitForTimeout(100)
    assert.equal((await t.out()).slider, slider)
    await t.touch('touchEnd')
  })

  await check('a toast over a dialog can be pressed, and outlives it', 'Dialogs', {}, async (t) => {
    await t.page.getByRole('button', { name: 'Open' }).click()
    await t.page.getByRole('button', { name: 'Toast' }).click()
    await t.page.getByRole('button', { name: 'Undo' }).last().click()
    assert.deepEqual(await t.out(), { dialog: true, drawer: false, undone: 1 })
    await t.page.getByRole('button', { name: 'Toast' }).click()
    // Opened over the dialog, a drawer takes the toasts with it.
    await t.page.getByRole('button', { name: 'Drawer' }).click()
    await t.page.getByRole('button', { name: 'Undo' }).last().click()
    assert.equal((await t.out()).undone, 2)
    await t.page.keyboard.press('Escape')
    await t.page.getByRole('button', { name: 'Toast' }).click()
    await t.page.keyboard.press('Escape')
    assert.equal((await t.out()).dialog, false)
    await t.page.getByRole('button', { name: 'Undo' }).last().click()
    assert.equal((await t.out()).undone, 3)
  })

  await check(
    'a toast that moves into a dialog keeps its countdown',
    'Dialogs',
    { reducedMotion: 'no-preference' },
    async (t) => {
      await t.page.getByRole('button', { name: 'Open' }).click()
      await t.page.getByRole('button', { name: 'Toast' }).click()
      await t.page.waitForTimeout(1200)
      const time = () =>
        t.page.evaluate(() =>
          Math.max(
            ...document
              .querySelector('.vsl-toast')
              .getAnimations({ subtree: true })
              .map((a) => a.currentTime),
          ),
        )
      const before = await time()
      await t.page.keyboard.press('Escape')
      const after = await time()
      assert.ok(before > 1000 && after >= before, `${before} → ${after} ms`)
    },
  )

  await check('Esc closes the tooltip first, then the dialog', 'Dialogs', {}, async (t) => {
    await t.page.getByRole('button', { name: 'Open' }).click()
    await t.page.getByRole('button', { name: 'Hinted' }).hover()
    await t.page.getByRole('tooltip').waitFor()
    await t.page.keyboard.press('Escape')
    assert.deepEqual([await t.page.getByRole('tooltip').count(), (await t.out()).dialog], [0, true])
    await t.page.keyboard.press('Escape')
    assert.equal((await t.out()).dialog, false)
  })

  await check('a finger scrolls the page over a grid; held, it lifts the tile', 'Grid', PHONE, async (t) => {
    const at = await t.middle('[data-key="a"]')
    await t.swipe(at, [at[0], at[1] - 90])
    assert.ok((await t.scrolled()) > 0, 'the page scrolled')
    assert.deepEqual((await t.out()).a, [0, 0])
    await t.page.evaluate(() => window.scrollTo(0, 0))
    const from = await t.middle('[data-key="a"]')
    await t.touch('touchStart', from)
    await t.page.waitForTimeout(500)
    for (let i = 1; i <= 10; i++) {
      await t.touch('touchMove', [from[0], from[1] + i * 15])
      await t.page.waitForTimeout(16)
    }
    await t.touch('touchEnd')
    await t.page.waitForTimeout(400)
    assert.deepEqual([(await t.out()).a, await t.scrolled()], [[0, 2], 0])
  })

  await check(
    'a tile carried to another page by the keys keeps the focus: put back, and saved late',
    'Pages',
    {},
    async (t) => {
      const { page } = t
      const tiles = () => page.locator('[data-key]').evaluateAll((l) => l.map((e) => e.dataset.key))
      const focused = () => page.evaluate(() => document.activeElement.dataset.key ?? document.activeElement.tagName)
      await page.locator('[data-key=b]').focus()
      for (const key of ['Space', 'PageDown']) await page.keyboard.press(key)
      assert.deepEqual([await tiles(), await focused()], [['b'], 'b'])
      await page.keyboard.press('Escape')
      assert.deepEqual([await tiles(), await focused()], [['a', 'b'], 'b'])
      for (const key of ['Space', 'PageDown', 'Space']) await page.keyboard.press(key)
      await page.waitForTimeout(400)
      assert.deepEqual([await tiles(), await focused(), (await t.out()).b], [['b'], 'b', [1, 2]])
    },
  )
  await check('a grid drawn at half its size: a tile goes where the mouse does', 'Board', {}, async (t) => {
    const { page } = t
    const from = await t.middle('[data-key="a"]')
    await page.mouse.move(...from)
    await page.mouse.down()
    await page.mouse.move(from[0] + 164, from[1], { steps: 6 })
    const box = await page.locator('.vsl-grid-drag__box').boundingBox()
    assert.ok(Math.abs(box.x + box.width / 2 - from[0] - 164) < 3, `under the mouse: ${box.x}`)
    await page.mouse.up()
    assert.deepEqual((await t.out()).a, [2, 0, 1, 1])
  })
  await check('the mouse opens the pads of a tile, and an arrow resizes it', 'Board', {}, async (t) => {
    const { page } = t
    await page.mouse.move(...(await t.middle('[data-key="b"]')))
    await page.mouse.move(...(await t.middle('[data-key="b"] .vsl-grid-canvas__pad >> nth=1')), { steps: 4 })
    await page.getByRole('button', { name: 'Grow one cell' }).hover()
    assert.equal(await page.locator('.vsl-grid-canvas__placed').textContent(), '2×1')
    await page.mouse.down()
    await page.mouse.up()
    assert.deepEqual((await t.out()).b, [1, 0, 2, 1])
  })
  await check('a finger selects a tile, opens its pad and presses an arrow', 'Board', PHONE, async (t) => {
    const { page } = t
    await page.touchscreen.tap(...(await t.middle('[data-key="b"]')))
    assert.equal((await t.out()).selected, 'b')
    await page.touchscreen.tap(...(await t.middle('[data-key="b"] .vsl-grid-canvas__pad >> nth=1')))
    await page.waitForTimeout(100)
    assert.deepEqual((await t.out()).b, [1, 0, 1, 1], 'opening the pad changes nothing yet')
    await page.touchscreen.tap(...(await t.middle('[aria-label="Grow one cell"]')))
    assert.deepEqual((await t.out()).b, [1, 0, 2, 1])
  })
  await check('the controls in a live tile take clicks, text and the focus', 'Board', {}, async (t) => {
    const { page } = t
    await page.mouse.click(...(await t.middle('[data-key="live"] button')))
    assert.equal((await t.out()).pressed, 1)
    await page.mouse.click(...(await t.middle('input')))
    await page.keyboard.type('a b')
    assert.equal(await page.locator('input').inputValue(), 'a b')
    assert.deepEqual((await t.out()).live, [0, 1, 2, 1])
  })
  await check('a thing dragged in lands under the mouse; Esc leaves no ghost for the next', 'Board', {}, async (t) => {
    const { page } = t
    const ghost = page.locator('.vsl-grid-canvas__placed')
    const cell = async (x, y) => {
      const b = await page.locator('.vsl-grid-canvas').boundingBox()
      return [b.x + (b.width / 4) * (x + 0.5), b.y + (b.height / 4) * (y + 0.5)]
    }
    const drag = async (x, y) => {
      await page.mouse.move(...(await t.middle('#new', -200)))
      await page.mouse.down()
      await page.mouse.move(...(await cell(x, y)), { steps: 5 })
    }
    await drag(2, 2)
    assert.equal(await ghost.textContent(), '2×1')
    await page.keyboard.press('Escape')
    await page.mouse.up()
    assert.equal(await ghost.count(), 0)
    await drag(2, 3)
    await page.mouse.up()
    const { dropped } = await t.out()
    assert.deepEqual([dropped[1], await ghost.count()], [3, 0])
  })
  await check('✕ by the keyboard goes on to the next tile, by the mouse it takes no focus', 'Board', {}, async (t) => {
    const { page } = t
    const focused = () => page.evaluate(() => document.activeElement.dataset.key ?? document.activeElement.tagName)
    await page.keyboard.press('Tab')
    assert.equal(await focused(), 'a')
    for (const key of ['Tab', 'Enter']) await page.keyboard.press(key)
    assert.equal(await focused(), 'b')
    await page.evaluate(() => document.activeElement.blur())
    await page.mouse.move(...(await t.middle('[data-key="b"]')))
    await page.mouse.click(...(await t.middle('[data-key="b"] [data-kind="remove"]')))
    const { a, b } = await t.out()
    assert.deepEqual([a, b, await focused()], [undefined, undefined, 'BODY'])
  })
  await check('Esc puts a dragged tile back, and leaves the dialog around it open', 'Grid', {}, async (t) => {
    await t.page.getByRole('button', { name: 'Open' }).click()
    const from = await t.middle('[data-key="a"]')
    await t.page.mouse.move(...from)
    await t.page.mouse.down()
    await t.page.mouse.move(from[0] + 10, from[1] + 20)
    await t.page.mouse.move(from[0], from[1] + 150, { steps: 5 })
    await t.page.keyboard.press('Escape')
    await t.page.mouse.up()
    const { a, dialog } = await t.out()
    assert.deepEqual([a, dialog], [[0, 0], true])
  })

  for (const cases of [tables, dates]) await cases(check)
  await check('a finger drags a page card', 'Strip', PHONE, async (t) => {
    const from = await t.middle('.vsl-page-strip__page')
    await t.swipe(from, [from[0] + 90, from[1]])
    assert.deepEqual((await t.out()).order, [1, 2, 0, 3])
  })

  await check(
    'long tabs scroll in their own row at 320 px',
    'Narrow',
    { viewport: { width: 320, height: 700 } },
    async (t) => {
      const page = () => t.page.evaluate(() => document.documentElement.scrollWidth)
      assert.equal(await page(), 320)
      const seen = (name) =>
        t.page.evaluate((n) => {
          const el = [...document.querySelectorAll('[role="tab"], [role="radio"]')].findLast((e) => e.textContent === n)
          const [a, b] = [el.getBoundingClientRect(), el.parentElement.getBoundingClientRect()]
          return a.left >= b.left - 1 && a.right <= b.right + 1
        }, name)
      assert.ok(await seen('Integrations'), 'the segment chosen from the start is in sight')
      await t.page.getByRole('tab', { name: 'Overview' }).first().focus()
      await t.page.keyboard.press('End')
      assert.equal((await t.out()).tab, 'Integrations')
      assert.deepEqual([await seen('Integrations'), await page(), await t.scrolled()], [true, 320, 0])
    },
  )
  await check(
    'no tab shows around the arrows of scrolled tabs',
    'Scrolled',
    { viewport: { width: 320, height: 700 } },
    async (t) => {
      await t.page.locator('.vsl-scrollable-tabs__strip').evaluate((e) => e.scrollTo({ left: 40 }))
      await t.page.waitForSelector('.vsl-scrollable-tabs__arrow[data-side="start"]')
      const under = await t.page.locator('.vsl-scrollable-tabs').evaluate((e) => {
        const { left, right, top, bottom } = e.getBoundingClientRect()
        const middle = (top + bottom) / 2
        const spots = [left + 1, right - 1].flatMap((x) => [top + 1, middle, bottom - 1].map((y) => [x, y]))
        return spots.filter(([x, y]) => document.elementFromPoint(x, y)?.closest('[role="tab"]')).length
      })
      assert.equal(under, 0)
    },
  )
  await check(
    'an undo bar takes the room its words need, and wraps in a narrow window',
    'Narrow',
    { viewport: { width: 320, height: 700 } },
    async (t) => {
      const [hung, long] = await t.page.locator('.vsl-undo-bar').all()
      const [a, b] = [await hung.boundingBox(), await long.boundingBox()]
      assert.ok(a.height <= 50, `one line: ${a.height} tall`)
      assert.ok(b.width <= 288 && b.height > 50, `wrapped: ${b.width}x${b.height}`)
    },
  )
  const texts = (t) => t.page.getByRole('menuitem').allTextContents()
  const box = (t, name) => t.page.getByRole('menu', { name }).boundingBox()
  await check('a right click opens a menu there, and its submenus stay in the window', 'Menus', {}, async (t) => {
    const { page } = t
    await page.getByRole('button', { name: 'Photo' }).focus()
    await page.mouse.click(250, 150, { button: 'right' })
    // Where it is told to stand it stands from the first frame on (with reduced motion, too).
    const left = await page.getByRole('menu').evaluate((m) => getComputedStyle(m).left)
    assert.equal(left, '250px')
    await page.waitForTimeout(100)
    const root = await box(t, 'Actions')
    assert.deepEqual([root.x, root.y], [250, 152])
    // rested on, an item opens its submenu beside it; a way across another item doesn't close it
    const [x, y] = await t.middle('[aria-haspopup="menu"]')
    await page.mouse.move(x, y)
    const png = await page.getByRole('menuitem', { name: 'PNG' }).boundingBox()
    const item = await page.getByRole('menuitem', { name: 'Export' }).boundingBox()
    assert.ok(Math.abs(png.y - item.y) < 1 && png.x >= root.x + root.width, `level and beside: ${png.x}, ${png.y}`)
    await page.mouse.move(x + 60, y + 38, { steps: 3 })
    await page.mouse.move(png.x + 20, png.y + 20, { steps: 3 })
    await page.waitForTimeout(400)
    assert.deepEqual(await texts(t), ['Copy', 'Export', 'PNG', 'More', 'Paste'])
    await page.mouse.click(5, 600)
    assert.deepEqual(await texts(t), [])
    // from the keyboard, in a window with no room on the right
    await page.setViewportSize({ width: 560, height: 500 })
    await page.getByRole('button', { name: 'Photo' }).focus()
    await page.keyboard.press('Shift+F10')
    for (const key of ['ArrowDown', 'ArrowRight', 'End', 'Enter']) await page.keyboard.press(key)
    assert.equal(await page.evaluate(() => document.activeElement.textContent), 'SVG')
    for (const name of ['Actions', 'Export', 'More']) {
      const b = await box(t, name)
      assert.ok(b.x >= 0 && b.x + b.width <= 560, `${name} from ${b.x} to ${b.x + b.width}`)
    }
    for (let i = 0; i < 3; i++) await page.keyboard.press('Escape')
    assert.deepEqual([await texts(t), await page.evaluate(() => document.activeElement.textContent)], [[], 'Photo'])
  })
  await check('a finger that rests opens it, and does not press what is under it', 'Menus', PHONE, async (t) => {
    const [x, y] = await t.middle('#area button')
    await t.touch('touchStart', [x, y])
    await t.page.waitForTimeout(800)
    await t.touch('touchEnd')
    await t.page.waitForTimeout(400)
    assert.deepEqual([await texts(t), (await t.out()).pressed], [['Copy', 'Export', 'Paste'], 0])
    await t.page.getByRole('menuitem', { name: 'Export' }).tap()
    await t.page.getByRole('menuitem', { name: 'PNG' }).tap()
    assert.deepEqual([await texts(t), (await t.out()).pressed], [[], 0])
  })
} finally {
  await browser.close()
  site.close()
  rmSync(outDir, { recursive: true, force: true })
}
console.log(`${ran - failed} of ${ran} passed`)
if (failed || !ran) process.exitCode = 1
