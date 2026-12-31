// The cases of gestures.mjs about forms, files, and where the focus goes.
import assert from 'node:assert/strict'

export default async function forms(check) {
  for (const [label, role, good, expected] of [
    ['Sum', 'spinbutton', '23', '23,a'],
    ['Kind', 'combobox', 'Beta', '12,b'],
  ]) {
    for (const action of ['Enter', 'click']) {
      await check(
        `required ${label}: ${action} cannot submit the previous value`,
        'RequiredFields',
        {},
        async ({ page, out }) => {
          const field = page.getByRole(role, { name: label })
          const send = page.getByRole('button', { name: 'Send' })
          await field.fill('xyz')
          if (action === 'Enter') await field.press('Enter')
          else await send.click()
          assert.deepEqual((await out()).sent, [])
          assert.equal(await field.inputValue(), 'xyz')
          await field.fill(good)
          await send.click()
          assert.deepEqual((await out()).sent, [expected])
        },
      )
    }
  }

  const focused = (page) => page.evaluate(() => document.activeElement.textContent || document.activeElement.tagName)

  await check(
    'a text that is no date keeps a form from being sent, by Enter and by its button',
    'Forms',
    {},
    async (t) => {
      const day = t.page.getByRole('textbox', { name: 'Day' })
      await day.fill('2026-02-31')
      await day.press('Enter')
      assert.deepEqual((await t.out()).sent, [])
      await day.fill('soon')
      await t.page.getByRole('button', { name: 'Send' }).click()
      assert.deepEqual([(await t.out()).sent, await focused(t.page)], [[], 'INPUT'])
      await day.fill('28/02/2026')
      await day.press('Enter')
      assert.deepEqual((await t.out()).sent, ['2026-02-28'])
      await day.fill('soon')
      await day.press('Enter')
      await day.fill('27/02/2026')
      await t.page.getByRole('button', { name: 'Send' }).click()
      assert.deepEqual((await t.out()).sent, ['2026-02-28', '2026-02-27'])
    },
  )

  await check(
    'a form sent by a key of the app has what is typed at that moment',
    'Forms',
    {},
    async ({ page, out }) => {
      const day = page.getByRole('textbox', { name: 'Day' })
      const send = () => page.evaluate(() => document.activeElement.form.requestSubmit())
      await day.fill('2026-03-01')
      await day.press('Enter')
      await day.fill('2026-02-31')
      await send()
      assert.deepEqual((await out()).sent, ['2026-03-01'])
      await day.fill('2026-03-02')
      await send()
      assert.deepEqual((await out()).sent, ['2026-03-01', '2026-03-02'])
    },
  )

  await check('a file dropped on an area that is off is not opened by the browser', 'Forms', {}, async (t) => {
    const cdp = await t.page.context().newCDPSession(t.page)
    const data = { items: [], files: [import.meta.filename], dragOperationsMask: 1 }
    for (const id of ['#off', '#on']) {
      const [x, y] = await t.middle(id)
      for (const type of ['dragEnter', 'dragOver', 'drop']) {
        await cdp.send('Input.dispatchDragEvent', { type, x, y, data })
      }
      await t.page.waitForTimeout(300)
      assert.equal(t.page.context().pages().length, 1)
      assert.equal((await t.out()).files, id === '#on' ? 1 : 0)
    }
  })

  await check('an item that goes when it is pressed leaves the focus in its menu', 'Forms', {}, async ({ page }) => {
    await page.getByRole('menuitem', { name: 'Three' }).focus()
    await page.keyboard.press('Enter')
    assert.equal(await focused(page), 'Two')
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    assert.equal(await focused(page), 'Two')
    await page.keyboard.press('Enter')
    assert.equal(await page.evaluate(() => document.activeElement.getAttribute('role')), 'menu')
  })

  await check('Tab goes from tile to tile, and into a live one alone', 'Board', {}, async (t) => {
    const stops = []
    await t.page.locator('[data-key="a"]').focus()
    for (let i = 0; i < 6; i++) {
      stops.push(await t.page.evaluate(() => document.activeElement.dataset.key ?? document.activeElement.textContent))
      await t.page.keyboard.press('Tab')
    }
    assert.ok(stops.includes('Press') && !stops.includes('Still'), stops.join())
    await t.page.locator('[data-key="b"] button', { hasText: 'Still' }).evaluate((el) => el.focus())
    await t.page.keyboard.press('Enter')
    assert.equal((await t.out()).pressed, 0)
    // Nor into the picture of a tile that is being dragged.
    const [x, y] = await t.middle('[data-key="b"]')
    await t.page.mouse.move(x, y)
    await t.page.mouse.down()
    await t.page.mouse.move(x + 30, y + 10, { steps: 5 })
    const inLayer = () => t.page.evaluate(() => !!document.activeElement.closest('.vsl-grid-drag'))
    assert.equal(await t.page.locator('.vsl-grid-drag button').count(), 1)
    for (let i = 0; i < 8; i++) {
      await t.page.keyboard.press('Tab')
      assert.equal(await inLayer(), false)
    }
    await t.page.mouse.up()
  })
}
