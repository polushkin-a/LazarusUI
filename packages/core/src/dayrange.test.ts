import { describe, expect, it } from 'vitest'
import { rangeProblems } from './dayrange'
import { daysOf, isBlocked, readRange } from './dayrange'

const taken = (day: string) => day === '2026-03-10'

describe('a range of days', () => {
  it('has its ends in order, and only real days', () => {
    expect(daysOf(['2026-03-05', '2026-03-01'])).toEqual(['2026-03-01', '2026-03-05'])
    expect(daysOf(['2026-03-05', '2026-02-30'])).toEqual(['2026-03-05', ''])
    expect(daysOf(['', '2026-03-05'])).toEqual(['', '2026-03-05'])
  })

  it('is kept from passing over a day that can’t be picked, but where it may', () => {
    const blocked = (a: string, b: string, o = {}) => isBlocked(a, b, { isDayDisabled: taken, ...o })
    expect([blocked('2026-03-08', '2026-03-12'), blocked('2026-03-12', '2026-03-08')]).toEqual([true, true])
    // the ends themselves are looked at elsewhere
    expect([blocked('2026-03-08', '2026-03-10'), blocked('2026-03-10', '2026-03-10')]).toEqual([false, false])
    expect(blocked('2026-03-08', '2026-03-12', { acrossDisabled: true })).toBe(false)
    expect(isBlocked('2026-03-08', '2026-03-12', {})).toBe(false)
  })

  it('every day between is looked at once, in order, whatever the months and years', () => {
    const seen = (a: string, b: string) => {
      const days: string[] = []
      isBlocked(a, b, { isDayDisabled: (day) => days.push(day) < 0 })
      return days
    }
    expect(seen('2024-02-27', '2024-03-02')).toEqual(['2024-02-28', '2024-02-29', '2024-03-01'])
    expect(seen('2026-03-05', '2026-03-06')).toEqual([])
    const long = seen('1999-12-30', '2001-01-02')
    expect([long.length, long[0], long.at(-1), new Set(long).size]).toEqual([368, '1999-12-31', '2001-01-01', 368])
    // The last days there are, and a text that is no day.
    expect(seen('9999-12-29', '9999-12-31')).toEqual(['9999-12-30'])
    expect(seen('2026-03-01', 'soon')).toEqual([])
  })

  it('that was picked is held against the rules of now', () => {
    const off = (day: string) => ({ isDayDisabled: (d: string) => d === day })
    const of = (from: string, to: string, rules = {}) => rangeProblems([from, to], rules)
    expect(of('2026-03-10', '2026-03-12')).toEqual([undefined, undefined])
    expect(of('', '')).toEqual([undefined, undefined])
    expect(of('soon', '2026-03-12', { min: '2026-01-01' })).toEqual(['format', undefined])
    expect(of('2026-03-12', '2026-03-10')).toEqual([undefined, 'order'])
    expect(of('2026-03-10', '2026-03-12', { min: '2026-03-11' })).toEqual(['range', undefined])
    expect(of('2026-03-10', '2026-03-12', off('2026-03-12'))).toEqual([undefined, 'range'])
    expect(of('2026-03-10', '2026-03-12', off('2026-03-11'))).toEqual([undefined, 'blocked'])
    expect(of('2026-03-10', '2026-03-12', { ...off('2026-03-11'), acrossDisabled: true })[1]).toBeUndefined()
  })

  it('an end that is no day is none of a new range', () => {
    expect(readRange(['1/3/2026', null], ['', 'soon'], 0, { locale: 'en-GB' })).toEqual({
      value: ['2026-03-01', ''],
      problems: [undefined, 'format'],
    })
  })

  it('is read end by end; two that don’t go together are the fault of the last one', () => {
    const read = (a: string | null, b: string | null, last: 0 | 1, was: [string, string] = ['', ''], o = {}) =>
      readRange([a, b], was, last, { locale: 'de', isDayDisabled: taken, ...o })
    const none = [undefined, undefined]
    expect(read('1.3.26', null, 0)).toEqual({ value: ['2026-03-01', ''], problems: none })
    expect(read('1.3.26', '5.3.26', 1)).toEqual({ value: ['2026-03-01', '2026-03-05'], problems: none })
    expect(read(' ', null, 0, ['2026-03-01', '2026-03-05'])).toEqual({ value: ['', '2026-03-05'], problems: none })
    expect(read(null, 'x', 1, ['2026-03-01', ''])).toEqual({
      value: ['2026-03-01', ''],
      problems: [undefined, 'format'],
    })
    expect(read('10.3.26', null, 0).problems).toEqual(['range', undefined])
    expect(read('5.3.26', '1.3.26', 0)).toEqual({ value: ['', '2026-03-01'], problems: ['order', undefined] })
    expect(read(null, '12.3.26', 1, ['2026-03-08', ''])).toEqual({
      value: ['2026-03-08', ''],
      problems: [undefined, 'blocked'],
    })
    expect(read(null, '12.3.26', 1, ['2026-03-08', ''], { acrossDisabled: true }).problems).toEqual(none)
  })
})
