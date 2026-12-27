// The cases of gestures.mjs about a long table, which draws only the rows in sight.
import assert from 'node:assert/strict'

export default async function tables(check) {
  /** What a long table shows: how many rows are drawn, the names in sight, where they stand, and the column widths. */
  const lines = (page) =>
    page.evaluate(() => {
      const box = document.querySelector('.vsl-table__scroll')
      const from = box.querySelector('thead th').getBoundingClientRect().bottom
      const { bottom } = box.getBoundingClientRect()
      const rows = [...box.querySelectorAll('tbody > .vsl-table__row')]
      const seen = rows
        .map((r) => [r.ariaRowIndex ? r.ariaRowIndex - 2 : r.sectionRowIndex, r.getBoundingClientRect()])
        .filter(([, b]) => b.bottom > from + 1 && b.top < bottom - 1)
      const widths = [...box.querySelectorAll('thead th')].map((h) => Math.round(h.getBoundingClientRect().width))
      const [first, last] = [seen[0], seen.at(-1)]
      return {
        ...{ drawn: rows.length, widths, seen: seen.map(([i]) => i), top: first?.[1].top - from },
        full: seen.length > 0 && first[1].top <= from + 1 && last[1].bottom >= bottom - 2,
        sideways: box.scrollWidth > box.clientWidth,
      }
    })
  await check('a long table draws the rows in sight, wherever it is scrolled to', 'Lines', {}, async (t) => {
    const { page } = t
    const box = page.locator('.vsl-table__scroll')
    const start = await lines(page)
    assert.ok(start.drawn < 60 && start.full && start.seen[0] === 0, JSON.stringify(start))
    await page.mouse.move(...(await t.middle('.vsl-table__scroll')))
    let last = start.seen[0]
    for (let i = 0; i < 12; i++) {
      await page.mouse.wheel(0, 700)
      await page.waitForTimeout(60)
      const now = await lines(page)
      assert.ok(now.full && now.seen[0] > last && now.drawn < 60, `down ${i}: ${JSON.stringify(now)}`)
      last = now.seen[0]
    }
    let settled
    for (const share of [0.5, 1, 0.2, 0]) {
      await box.evaluate((el, s) => el.scrollTo(0, (el.scrollHeight - el.clientHeight) * s), share)
      await page.waitForTimeout(100)
      const now = await lines(page)
      assert.ok(now.full && now.drawn < 60 && !now.sideways, `at ${share}: ${JSON.stringify(now)}`)
      settled ??= now.widths // longer words have made room for themselves by now
      assert.deepEqual(now.widths, settled, 'the columns keep their widths')
      if (share === 1) assert.equal(now.seen.at(-1), 4999)
      if (share === 0) assert.equal(now.seen[0], 0)
    }
  })
  await check('up over rows of unknown heights: the ones in sight move by the wheel alone', 'Lines', {}, async (t) => {
    const { page } = t
    await page.locator('.vsl-table__scroll').evaluate((el) => el.scrollTo(0, 100_000))
    await page.waitForTimeout(100)
    await page.mouse.move(...(await t.middle('.vsl-table__scroll')))
    const where = (i) =>
      page.evaluate((n) => document.querySelector(`[aria-rowindex="${n + 2}"]`).getBoundingClientRect().top, i)
    for (let i = 0; i < 15; i++) {
      const row = (await lines(page)).seen[0]
      const before = await where(row)
      await page.mouse.wheel(0, -150)
      await page.waitForTimeout(60)
      const moved = (await where(row)) - before
      assert.ok(Math.abs(moved - 150) < 2, `turn ${i}: ${moved}`)
    }
  })
  await check(
    'the keyboard goes from row to row of a long table, also from one scrolled away',
    'Lines',
    {},
    async (t) => {
      const { page } = t
      const on = () => page.evaluate(() => Number(document.activeElement.closest('[aria-rowindex]')?.ariaRowIndex) - 2)
      const box = page.locator('.vsl-table__scroll')
      await page.getByRole('button', { name: 'Line 3', exact: true }).focus()
      await box.evaluate((el) => el.scrollTo(0, 60_000))
      await page.waitForTimeout(100)
      assert.equal(await on(), 3, 'the row with the focus stays')
      for (const key of ['Tab', 'Tab']) await page.keyboard.press(key) // the tick of row 4, then its name
      await page.waitForTimeout(100)
      const now = await lines(page)
      assert.ok((await on()) === 4 && now.seen.includes(4) && now.full, JSON.stringify(now))
      for (let i = 0; i < 80; i++) await page.keyboard.press('Tab')
      await page.waitForTimeout(100)
      assert.equal(await on(), 44)
      await page.keyboard.press('Enter')
      assert.equal((await t.out()).pressed, 44)
      await box.evaluate((el) => el.scrollTo(0, 0))
      await page.waitForTimeout(100)
      for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab')
      assert.equal(await on(), 42)
    },
  )
  await check('a long table: new rows, another order and another width', 'Lines', {}, async (t) => {
    const { page } = t
    const box = page.locator('.vsl-table__scroll')
    await box.evaluate((el) => el.scrollTo(0, 60_040))
    await page.waitForTimeout(100)
    const before = await lines(page)
    await page.getByRole('button', { name: 'Add' }).click()
    const after = await lines(page)
    assert.equal(after.seen[0], before.seen[0] + 1)
    assert.ok(Math.abs(after.top - before.top) < 2, `the rows in sight stay: ${before.top} → ${after.top}`)
    await page.getByRole('button', { name: 'Narrow' }).click()
    await page.waitForTimeout(100)
    const narrow = await lines(page)
    assert.ok(narrow.full && !narrow.sideways && narrow.widths[0] < before.widths[0], JSON.stringify(narrow))
    assert.equal(narrow.seen[0], after.seen[0])
    await page.getByRole('button', { name: 'Name' }).click()
    await page.waitForTimeout(100)
    const sorted = await lines(page)
    assert.ok(sorted.seen[0] === 0 && sorted.full, JSON.stringify(sorted))
    await page.locator('thead').getByRole('checkbox').click()
    assert.equal((await t.out()).selected.length, 5001)
  })
  await check('the end of a long table: rows that go above, and the row that makes it long', 'Lines', {}, async (t) => {
    const { page } = t
    const box = page.locator('.vsl-table__scroll')
    const toEnd = async () => {
      for (let i = 0; i < 3; i++) {
        await box.evaluate((el) => el.scrollTo(0, el.scrollHeight))
        await page.waitForTimeout(60)
      }
      return lines(page)
    }
    const press = async (name) => {
      await page.getByRole('button', { name, exact: true }).click()
      await page.waitForTimeout(60)
      return lines(page)
    }
    const end = await toEnd()
    const dropped = await press('Drop')
    assert.equal(dropped.seen.at(-1), 4989)
    assert.equal(dropped.seen[0], end.seen[0] - 10)
    await press('High')
    const short = await toEnd()
    assert.ok(short.drawn === 100 && short.seen.at(-1) === 99, JSON.stringify(short))
    const long = await press('Append')
    assert.ok(long.drawn < 60 && long.full, JSON.stringify(long))
    assert.equal(long.seen[0], short.seen[0])
  })
}
