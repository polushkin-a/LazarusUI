// The cases of gestures.mjs about menus.
import assert from 'node:assert/strict'

export default async function menus(check, PHONE) {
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
}
