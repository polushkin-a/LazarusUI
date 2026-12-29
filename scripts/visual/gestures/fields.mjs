// The cases of gestures.mjs about fields: what a real selection, a real key and a real focus make of them.
import assert from 'node:assert/strict'

export default async function fields(check) {
  const send = (page) => page.evaluate(() => document.querySelector('form').requestSubmit())
  const turned = (page, off) =>
    page.waitForFunction((o) => JSON.parse(document.getElementById('out').textContent).off === o, off)

  await check('a list closed by its fieldset stays closed, and leaves the focus alone', 'Fields', {}, async (t) => {
    const { page } = t
    const list = page.getByRole('listbox')
    for (const open of [
      () => page.getByRole('button', { name: /Kind/ }).click(),
      () => page.getByRole('textbox', { name: 'At' }).press('ArrowDown'),
    ]) {
      await page.getByRole('button', { name: 'Blink' }).click()
      await open()
      assert.equal(await list.count(), 1)
      await turned(page, true)
      assert.equal(await list.count(), 0)
      const note = page.getByRole('textbox', { name: 'Note' })
      await note.focus()
      await turned(page, false)
      await page.waitForTimeout(100)
      assert.equal(await list.count(), 0)
      assert.equal(await note.evaluate((el) => el === document.activeElement), true)
    }
  })

  await check(
    'a number edited by a selection keeps its size, one pasted over it all is new',
    'Fields',
    {},
    async (t) => {
      const { page } = t
      await page.context().grantPermissions(['clipboard-read', 'clipboard-write'])
      const sum = page.getByRole('spinbutton', { name: 'Sum' })
      const now = async () => [await sum.inputValue(), await sum.getAttribute('aria-valuenow')]
      const tail = () => sum.evaluate((el) => el.setSelectionRange(3, 5))
      await sum.focus()
      await tail()
      await page.keyboard.press('Backspace')
      assert.deepEqual(await now(), ['1,2', '12'])
      await page.keyboard.press('Escape')
      await tail()
      await page.keyboard.type('7')
      assert.deepEqual(await now(), ['1,27', '127'])
      await page.keyboard.press('Escape')
      await page.evaluate(() => navigator.clipboard.writeText('1,27'))
      await page.keyboard.press('ControlOrMeta+a')
      await page.keyboard.press('ControlOrMeta+v')
      assert.deepEqual(await now(), ['1,27', '1.27'])
    },
  )

  await check('a required field with only a space in it stops the form', 'Fields', {}, async (t) => {
    const at = t.page.getByRole('textbox', { name: 'At' })
    await at.fill(' ')
    await send(t.page)
    assert.deepEqual((await t.out()).sent, [])
    assert.ok(await at.evaluate((el) => el.validationMessage))
    await at.fill('09:00')
    await send(t.page)
    assert.deepEqual((await t.out()).sent, ['09:00,1235,3'])
  })

  await check('a form reset while a stepper is typed in submits what it shows', 'Fields', {}, async (t) => {
    const { page } = t
    await page.getByRole('spinbutton', { name: 'Count' }).click()
    await page.keyboard.type('17')
    await page.evaluate(() => document.querySelector('form').reset())
    await page.waitForTimeout(50)
    assert.equal(await page.evaluate(() => document.activeElement.value), '3')
    await page.getByRole('textbox', { name: 'At' }).fill('10:00')
    await send(page)
    assert.deepEqual((await t.out()).sent, ['10:00,1235,3'])
  })
}
