import { describe, expect, it } from 'vitest'
import { bool, type Entry, num, pick, text } from './schema'
import { clampCell, initial, MAX_CELL, MIN_CELL, reduce, valuesOf } from './state'

const entry = (id: string, size: [number, number], fields: Entry['fields']): Entry => ({
  id,
  name: id,
  group: 'Metrics',
  icon: 'tag',
  size,
  fields,
  render: () => null,
})
const A = entry('a', [2, 2], [text('label', 'Label', 'CPU'), num('value', 'Value', 5, 0, 10)])
const B = entry('b', [4, 1], [bool('on', 'On', false), pick('view', 'View', ['x', 'y'])])

describe('gallery state', () => {
  it('opens on an entry at its footprint, the reference cell, English, its defaults', () => {
    const s = initial(A)
    expect(s).toEqual({
      id: 'a',
      w: 2,
      h: 2,
      cell: 74,
      text: 'English',
      strip: false,
      values: { a: { label: 'CPU', value: 5 } },
    })
    expect(valuesOf(s, A)).toEqual({ label: 'CPU', value: 5 })
  })

  it('picks another type at its footprint and keeps each type’s settings', () => {
    let s = initial(A)
    s = reduce(s, { type: 'set', field: A.fields[1], value: 99 })
    expect(valuesOf(s, A).value).toBe(10)
    s = reduce(s, { type: 'pick', entry: B })
    expect([s.id, s.w, s.h]).toEqual(['b', 4, 1])
    expect(valuesOf(s, B)).toEqual({ on: false, view: 'x' })
    s = reduce(s, { type: 'set', field: B.fields[1], value: 'y' })
    s = reduce(s, { type: 'pick', entry: A })
    expect(valuesOf(s, A).value).toBe(10)
    expect(valuesOf(s, B).view).toBe('y')
    // Picking the type showing changes nothing.
    expect(reduce(s, { type: 'pick', entry: A })).toBe(s)
  })

  it('a type never set reads its defaults, under any values stored for it', () => {
    const s = { ...initial(A), values: { a: { label: 'GPU' } } }
    expect(valuesOf(s, A)).toEqual({ label: 'GPU', value: 5 })
  })

  it('keeps the footprint and the cell in range', () => {
    let s = initial(A)
    s = reduce(s, { type: 'size', w: 12 })
    expect([s.w, s.h]).toEqual([8, 2])
    s = reduce(s, { type: 'size', h: 0 })
    expect([s.w, s.h]).toEqual([8, 1])
    s = reduce(s, { type: 'cell', cell: 500 })
    expect(s.cell).toBe(MAX_CELL)
    s = reduce(s, { type: 'cell', cell: 10 })
    expect(s.cell).toBe(MIN_CELL)
    expect(clampCell(80.4)).toBe(80)
  })

  it('switches the text mode (a known one only) and the every-size strip', () => {
    let s = initial(A)
    s = reduce(s, { type: 'text', mode: 'Pseudo' })
    expect(s.text).toBe('Pseudo')
    expect(reduce(s, { type: 'text', mode: 'Klingon' })).toBe(s)
    s = reduce(s, { type: 'strip', on: true })
    expect(s.strip).toBe(true)
  })

  it('resets a type to its footprint and defaults', () => {
    let s = initial(A)
    s = reduce(s, { type: 'set', field: A.fields[0], value: 'GPU' })
    s = reduce(s, { type: 'size', w: 5, h: 5 })
    s = reduce(s, { type: 'reset', entry: A })
    expect([s.w, s.h]).toEqual([2, 2])
    expect(valuesOf(s, A)).toEqual({ label: 'CPU', value: 5 })
  })
})
