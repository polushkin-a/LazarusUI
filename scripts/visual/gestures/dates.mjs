// The cases of gestures.mjs about picking days and times.
import assert from 'node:assert/strict'

export default async function dates(check) {
  const phone = { viewport: { width: 320, height: 600 }, hasTouch: true, isMobile: true }
  /** The days of the range on show, and whether what is drawn stands in the window. */
  const shown = (page) =>
    page.evaluate(() => {
      const card = document.querySelector('.vsl-popover')?.getBoundingClientRect()
      const days = [...document.querySelectorAll('td[aria-selected="true"]')].map((d) => d.textContent)
      const fits = !card || (card.left >= 0 && card.top >= 0 && card.right <= innerWidth && card.bottom <= innerHeight)
      return { days: days.join(' '), open: !!card, fits, scrolled: scrollY }
    })
  const day = (page, name) => page.getByRole('button', { name })

  await check('a range of days follows the pointer between two presses', 'Dates', {}, async ({ page, out }) => {
    await page.getByRole('button', { name: 'Choose dates' }).first().click()
    assert.deepEqual(await shown(page), { days: '10 11 12 13', open: true, fits: true, scrolled: 0 })
    await day(page, / 25\. März/).click()
    await day(page, / 28\. März/).hover()
    assert.equal((await shown(page)).days, '25 26 27 28')
    await day(page, / 23\. März/).hover()
    assert.equal((await shown(page)).days, '23 24 25')
    // the first Esc gives up the range that was begun, the second one the calendar
    await page.keyboard.press('Escape')
    assert.equal((await shown(page)).days, '10 11 12 13')
    await day(page, / 25\. März/).click()
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press('ArrowRight')
    // April begins with the week of 30 March
    assert.equal((await shown(page)).days, '30 31 1 2')
    await page.keyboard.press('Enter')
    assert.deepEqual([(await out()).stay, (await shown(page)).open], [['2026-03-25', '2026-04-02'], false])
  })

  await check('two dates and their calendar fit a small phone', 'Dates', phone, async ({ page, out }) => {
    const cut = await page
      .locator('.vsl-date-range input:not([type=hidden])')
      .evaluateAll((all) => all.filter((i) => i.scrollWidth > i.clientWidth).length)
    assert.equal(cut, 0)
    // where a field is as wide as its content, it still isn't wider than its place
    const [place, field] = await page
      .locator('#narrow, #narrow .vsl-text-field__pill')
      .evaluateAll((all) => all.map((el) => el.getBoundingClientRect().width))
    assert.ok(field <= place, `a field of ${field} in ${place}`)
    await page.getByRole('button', { name: 'Choose dates' }).first().tap()
    assert.deepEqual(await shown(page), { days: '10 11 12 13', open: true, fits: true, scrolled: 0 })
    await day(page, / 20\. März/).tap()
    await day(page, / 18\. März/).tap()
    assert.deepEqual([(await out()).stay, (await shown(page)).open], [['2026-03-18', '2026-03-20'], false])
  })

  await check('a list of times opens with the chosen one in its middle', 'Dates', phone, async ({ page, out }) => {
    await page.getByRole('button', { name: 'Choose a time' }).tap()
    const at = await page.evaluate(() => {
      const [card, row] = ['.vsl-popover', '[role=option][aria-selected=true]'].map((s) =>
        document.querySelector(s).getBoundingClientRect(),
      )
      return {
        off: row.top + row.height / 2 - (card.top + card.height / 2),
        focused: document.activeElement.textContent,
      }
    })
    assert.ok(Math.abs(at.off) < 25 && at.focused === '2:30 PM', JSON.stringify(at))
    assert.deepEqual(await shown(page), { days: '', open: true, fits: true, scrolled: 0 })
    await page.getByRole('option', { name: '3:30 PM' }).tap()
    assert.deepEqual([(await out()).time, (await shown(page)).open], ['15:30', false])
    // typed, with no colon
    await page.locator('#time input:not([type=hidden])').fill('915a')
    await page.keyboard.press('Enter')
    assert.equal((await out()).time, '09:15')
  })
}
