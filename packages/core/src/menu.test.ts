import { expect, it } from 'vitest'
import { menuRuns } from './menu'

it('a heading names what follows up to the next one or a divider, which stands alone', () => {
  const [a, b, c, line, view, sort] = ['a', 'b', 'c', '-', 'View', 'Sort']
  const items = [a, b, line, c, view, a, sort, b, c, line, a].map((x) =>
    x === '-' ? { divider: true as const } : /^[A-Z]/.test(x) ? { heading: x } : { label: x },
  )
  const told = menuRuns<{ divider?: true; heading?: string; label?: string }>(items).map((r) => [
    r.heading?.heading,
    r.rows.map(([it, at]) => `${it.label ?? line}${at}`).join(' '),
  ])
  expect(told).toEqual([
    [undefined, 'a0 b1'],
    [undefined, '-2'],
    [undefined, 'c3'],
    ['View', 'a5'],
    ['Sort', 'b7 c8'],
    [undefined, '-9'],
    [undefined, 'a10'],
  ])
  expect(menuRuns([])).toEqual([])
})
