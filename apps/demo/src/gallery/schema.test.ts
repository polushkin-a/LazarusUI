import { spanPx } from '@lazarus-ui/core'
import { describe, expect, it } from 'vitest'
import {
  bool,
  boxFor,
  clampCells,
  coerce,
  defaultsOf,
  list,
  MAX_CELLS,
  MIN_CELLS,
  n,
  num,
  on,
  opt,
  pick,
  series,
  STRIP,
  str,
  text,
  visible,
} from './schema'

describe('gallery schema', () => {
  const fields = [
    text('label', 'Label', 'CPU'),
    num('value', 'Value', 5, 0, 10, 0.5),
    bool('alerts', 'Alerts', true),
    num('warn', 'Warn', 7, 0, 10, 1, 'alerts'),
    pick('view', 'View', ['a', 'b', 'c']),
    pick('mode', 'Mode', ['x', 'y'], 'y', 'alerts'),
  ]

  it('builds fields with their defaults, an optional step and a switch they hang under', () => {
    expect(fields[1]).toEqual({
      type: 'num',
      key: 'value',
      label: 'Value',
      def: 5,
      min: 0,
      max: 10,
      step: 0.5,
      when: undefined,
    })
    expect(num('k', 'K', 1, 0, 2).type === 'num' && num('k', 'K', 1, 0, 2).step).toBe(1)
    expect(fields[4]).toMatchObject({ type: 'pick', def: 'a', options: ['a', 'b', 'c'] })
    expect(fields[5]).toMatchObject({ def: 'y', when: 'alerts' })
    expect(defaultsOf(fields)).toEqual({ label: 'CPU', value: 5, alerts: true, warn: 7, view: 'a', mode: 'y' })
  })

  it('coerces a raw value to its field: text, switch, choice, a number clamped and snapped', () => {
    const [t, v, b, , p] = fields
    expect(coerce(t, 12)).toBe('12')
    expect(coerce(b, 'true')).toBe(true)
    expect(coerce(b, 'no')).toBe(false)
    expect(coerce(b, true)).toBe(true)
    expect(coerce(p, 'b')).toBe('b')
    expect(coerce(p, 'z')).toBe('a')
    expect(coerce(v, 3.3)).toBe(3.5)
    expect(coerce(v, '7.74')).toBe(7.5)
    expect(coerce(v, 99)).toBe(10)
    expect(coerce(v, -4)).toBe(0)
    expect(coerce(v, 'abc')).toBe(5)
    expect(coerce(num('s', 'S', 0, 0, 1, 0.1), 0.30000000000000004)).toBe(0.3)
    // A field without a step snaps to whole numbers.
    expect(coerce({ type: 'num', key: 'k', label: 'K', def: 0, min: 0, max: 9 }, 2.6)).toBe(3)
  })

  it('shows a field under a switch only while the switch is on', () => {
    expect(visible(fields, { alerts: true }).map((f) => f.key)).toEqual([
      'label',
      'value',
      'alerts',
      'warn',
      'view',
      'mode',
    ])
    expect(visible(fields, { alerts: false }).map((f) => f.key)).toEqual(['label', 'value', 'alerts', 'view'])
  })

  it('reads values typed: a string, a number, a switch, an empty text as none, a comma list', () => {
    const v = { a: 'x', b: 3, c: true, d: '', e: ' one, two ,, three ' }
    expect(str(v, 'a')).toBe('x')
    expect(str(v, 'missing')).toBe('')
    expect(n(v, 'b')).toBe(3)
    expect(n(v, 'missing')).toBe(0)
    expect(on(v, 'c')).toBe(true)
    expect(on(v, 'a')).toBe(false)
    expect(opt(v, 'd')).toBeUndefined()
    expect(opt(v, 'a')).toBe('x')
    expect(list(v, 'e')).toEqual(['one', 'two', 'three'])
    expect(list(v, 'missing')).toEqual([])
  })

  it('keeps a footprint within the grid and sizes its box at the cell', () => {
    expect(clampCells(0)).toBe(MIN_CELLS)
    expect(clampCells(3.4)).toBe(3)
    expect(clampCells(99)).toBe(MAX_CELLS)
    expect(boxFor(2, 3, 74)).toEqual({ width: spanPx(2, 74), height: spanPx(3, 74) })
    expect(boxFor(1, 1, 60)).toEqual({ width: 60, height: 60 })
  })

  it('draws a deterministic series around its base', () => {
    const s = series(40, 10, 2)
    expect(s).toHaveLength(40)
    expect(s).toEqual(series(40, 10, 2))
    expect(s[0]).toBe(10)
    expect(Math.max(...s)).toBeLessThanOrEqual(12.1)
    expect(Math.min(...s)).toBeGreaterThanOrEqual(7.9)
    expect(series(-3, 1, 1)).toEqual([])
    expect(series(2.6, 1, 0)).toEqual([1, 1, 1])
  })

  it('offers the common footprints for the every-size strip', () => {
    expect(STRIP).toContainEqual([1, 1])
    expect(STRIP).toContainEqual([4, 4])
    expect(new Set(STRIP.map((s) => s.join('x'))).size).toBe(STRIP.length)
  })
})
