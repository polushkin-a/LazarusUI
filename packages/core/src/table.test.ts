import { describe, expect, it } from 'vitest'
import { keysOf, nextSort, pageCount, pageItems, type SortValue, selectionOf, sortRows, withKeys } from './table'

describe('sorting rows', () => {
  const sorted = (dir: 'asc' | 'desc', ...v: SortValue[]) => sortRows(v, dir, (x) => x, 'en')

  it('text as people read it, numbers and dates by size, false before true', () => {
    expect(sorted('asc', 'Item 10', 'item 2', 'Ärger', 'Zug')).toEqual(['Ärger', 'item 2', 'Item 10', 'Zug'])
    expect(sorted('desc', 2, 10, -1)).toEqual([10, 2, -1])
    const [a, b] = [new Date(2020, 1), new Date(2021, 1)]
    expect(sorted('asc', b, a)).toEqual([a, b])
    expect(sorted('asc', true, false)).toEqual([false, true])
    expect(sorted('asc', 'b', 3)).toEqual([3, 'b'])
  })

  it('rows without a value go last either way; zero and false are values', () => {
    expect(sorted('asc', null, 2, undefined, 0, Number.NaN)).toEqual([0, 2, null, undefined, Number.NaN])
    expect(sorted('desc', null, 0, 2)).toEqual([2, 0, null])
    expect(sorted('desc', '', 'a', 'b')).toEqual(['b', 'a', ''])
    expect(sorted('asc', null, true, false)).toEqual([false, true, null])
  })

  it('equal rows keep their order, and the rows passed in theirs', () => {
    const rows = [
      { id: 1, v: 'b' },
      { id: 2, v: 'a' },
      { id: 3, v: 'B' },
    ]
    expect(sortRows(rows, 'desc', (r) => r.v, 'en').map((r) => r.id)).toEqual([1, 3, 2])
    expect(rows[0]?.id).toBe(1)
  })

  it('a press goes up, down, and back to no order; another column starts anew', () => {
    const up = nextSort(null, 'a')
    const down = nextSort(up, 'a')
    expect([up, down, nextSort(down, 'a'), nextSort(down, 'b')]).toEqual([
      { key: 'a', dir: 'asc' },
      { key: 'a', dir: 'desc' },
      null,
      { key: 'b', dir: 'asc' },
    ])
  })
})

it('selection: how much of the keys, and putting some in or out', () => {
  expect([
    selectionOf(['a', 'b'], ['a', 'b', 'z']),
    selectionOf(['a', 'b'], ['a']),
    selectionOf(['a'], ['z']),
    selectionOf([], ['z']),
  ]).toEqual(['all', 'some', 'none', 'none'])
  expect(withKeys(['z', 'a'], ['a', 'b'], true)).toEqual(['z', 'a', 'b'])
  expect(withKeys(['z', 'a'], ['a', 'b'], false)).toEqual(['z'])
})

describe('keysOf', () => {
  it('is the id of a row, or else its place, whatever the order they are asked in', () => {
    const rows = [{ id: 7 }, { name: 'b' }, { id: null }]
    expect([...rows].reverse().map(keysOf<object>(rows))).toEqual(['#2', '#1', '7'])
    expect(rows.map(keysOf<object>(rows, 20))).toEqual(['7', '#21', '#22'])
  })
})

describe('pages', () => {
  it('counts them, at least one', () => {
    expect([pageCount(0, 10), pageCount(10, 10), pageCount(11, 10), pageCount(3, 0)]).toEqual([1, 1, 2, 3])
  })

  it('lists all of a few, and leaves out the middle of many, always as many items', () => {
    expect(pageItems(0, 7)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(pageItems(0, 20)).toEqual([0, 1, 2, 3, 4, null, 19])
    expect(pageItems(3, 20)).toEqual([0, 1, 2, 3, 4, null, 19])
    expect(pageItems(4, 20)).toEqual([0, null, 3, 4, 5, null, 19])
    expect(pageItems(15, 20)).toEqual([0, null, 14, 15, 16, null, 19])
    expect(pageItems(16, 20)).toEqual([0, null, 15, 16, 17, 18, 19])
    expect(pageItems(10, 20, 0)).toEqual([0, null, 10, null, 19])
    for (let p = 0; p < 20; p++) {
      const items = pageItems(p, 20, 2)
      expect(items).toHaveLength(9)
      expect(items).toContain(p)
    }
  })
})
