import { expect, it } from 'vitest'
import { openAtFirst } from './tree'

it('a tree opens at its first section, or where it is told to', () => {
  const sections = [{ id: 'a' }, { id: 'b' }]
  expect(openAtFirst(sections)).toEqual({ a: true })
  expect(openAtFirst(sections, ['b', 'b/x'])).toEqual({ b: true, 'b/x': true })
  expect([openAtFirst(sections, []), openAtFirst([])]).toEqual([{}, {}])
})
