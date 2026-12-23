import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addDays,
  addMonths,
  dayNumber,
  dayOrder,
  dayParts,
  formatDay,
  isoDay,
  monthWeeks,
  parseDay,
  readDay,
  startOfWeek,
  today,
  weekStartOf,
  weekday,
  weekdayNames,
} from './calendar'

afterEach(() => void vi.restoreAllMocks())

describe('days', () => {
  it('reads and writes ISO days, and only days that exist', () => {
    expect(dayParts('2024-02-29')).toEqual({ y: 2024, m: 2, d: 29 })
    expect([dayParts('2026-02-29'), dayParts('2026-13-01'), dayParts('1.2.2026')]).toEqual([null, null, null])
    expect([isoDay({ y: 26, m: 3, d: 1 }), isoDay({ y: 2026, m: 4, d: 31 })]).toEqual(['0026-03-01', null])
    expect(today(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05')
    expect(today()).toMatch(/^\d{4}-\d\d-\d\d$/)
  })

  it('counts over months, years and clock changes', () => {
    expect([addDays('2026-02-28', 1), addDays('2026-01-01', -1), addDays('2026-03-28', 2)]).toEqual([
      '2026-03-01',
      '2025-12-31',
      '2026-03-30',
    ])
    expect([addMonths('2026-01-31', 1), addMonths('2024-02-29', 12), addMonths('2026-01-15', -1)]).toEqual([
      '2026-02-28',
      '2025-02-28',
      '2025-12-15',
    ])
    expect(addDays('not a day', 1)).toBe('1970-01-02')
  })

  it('a month is whole weeks from the day weeks start on', () => {
    expect([weekday('2026-12-23'), startOfWeek('2026-12-23', 1), startOfWeek('2026-12-23', 0)]).toEqual([
      3,
      '2026-12-21',
      '2026-12-20',
    ])
    const feb = monthWeeks('2027-02-10', 1)
    expect([feb.length, feb[0]?.[0], feb.at(-1)?.[6]]).toEqual([4, '2027-02-01', '2027-02-28'])
    const aug = monthWeeks('2026-08-10', 1)
    expect([aug.length, aug[0]?.[0], aug.at(-1)?.[6]]).toEqual([6, '2026-07-27', '2026-09-06'])
  })
})

describe('locales', () => {
  it('where weeks start', () => {
    expect(['de-DE', 'en-US', 'en-GB', 'ar-EG', 'ru', 'en'].map((l) => weekStartOf(l))).toEqual([1, 0, 1, 6, 1, 0])
    expect(weekStartOf()).toBeTypeOf('number')
    expect(weekStartOf('not a locale')).toBe(1)
  })

  it('where weeks start, without Intl.Locale: by the region in the tag', () => {
    vi.spyOn(Intl, 'Locale').mockImplementation(
      class {
        constructor() {
          throw new Error('missing')
        }
      } as never,
    )
    expect(['en-US', 'zh-Hant-TW', 'de-DE', 'en'].map((l) => weekStartOf(l))).toEqual([0, 0, 1, 1])
  })

  it('names the days of a week, by a letter where the names are long', () => {
    const week = monthWeeks('2026-03-01', 1)[0] as string[]
    expect(weekdayNames(week, 'en')).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(Math.max(...weekdayNames(week, 'ar-EG').map((n) => n.length))).toBe(1)
  })

  it('a field reads a day, or says what is wrong with it', () => {
    const o = { locale: 'de', min: '2026-03-02', max: '2026-03-30', isDayDisabled: (d: string) => d === '2026-03-05' }
    expect(['2.3.2026', '1.3.2026', '31.3.2026', '5.3.2026', 'x'].map((t) => readDay(t, o))).toEqual([
      { day: '2026-03-02' },
      { problem: 'range' },
      { problem: 'range' },
      { problem: 'range' },
      { problem: 'format' },
    ])
    expect(readDay('1.3.2026', { locale: 'de' })).toEqual({ day: '2026-03-01' })
  })

  it('where weeks start, on a platform that does not know: by region', () => {
    class Bare {
      region: string | undefined
      constructor(tag: string) {
        this.region = tag.split('-')[1]
      }
      maximize() {
        return { region: undefined }
      }
    }
    vi.spyOn(Intl, 'Locale').mockImplementation(Bare as never)
    expect(['pt-BR', 'ar-EG', 'fr-FR', 'fr'].map((l) => weekStartOf(l))).toEqual([0, 6, 1, 1])
  })

  it('writes a day the way the locale does, in the Gregorian calendar', () => {
    expect([formatDay('2026-03-01', 'de'), formatDay('2026-03-01', 'en-US')]).toEqual(['01.03.2026', '03/01/2026'])
    expect(formatDay('2026-03-01', 'th', { year: 'numeric' })).toContain('2026')
    expect(formatDay('2026-03-01', 'en', { month: 'long', year: 'numeric' })).toBe('March 2026')
  })

  it('the number of a day alone, without the words some locales add', () => {
    expect([dayNumber('2026-03-01', 'ja'), dayNumber('2026-03-12', 'ar-EG')]).toEqual(['1', '١٢'])
  })

  it('knows the order of the parts', () => {
    expect(['de', 'en-US', 'sv', 'ar-EG'].map((l) => dayOrder(l).order.join(''))).toEqual(['dmy', 'mdy', 'ymd', 'dmy'])
    expect(dayOrder('de').pattern).toBe('dd.mm.yyyy')
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(
      class {
        format = () => '?'
      } as never,
    )
    expect(dayOrder('de')).toEqual({ order: ['y', 'm', 'd'], pattern: 'yyyy-mm-dd' })
  })

  it('reads a typed date', () => {
    expect([parseDay('1.3.2026', 'de'), parseDay('3/1/2026', 'en-US'), parseDay('01 03 2026', 'de')]).toEqual(
      Array(3).fill('2026-03-01'),
    )
    expect([parseDay('2026-03-01', 'de'), parseDay('٠١/٠٣/٢٠٢٦', 'ar-EG')]).toEqual(Array(2).fill('2026-03-01'))
    expect([parseDay('31.2.2026', 'de'), parseDay('1.3.', 'de'), parseDay('tomorrow')]).toEqual([null, null, null])
  })

  it('a two-digit year is near today', () => {
    vi.useFakeTimers({ now: new Date(2026, 5, 1) })
    try {
      expect([parseDay('1.3.27', 'de'), parseDay('1.3.46', 'de'), parseDay('1.3.47', 'de')]).toEqual([
        '2027-03-01',
        '2046-03-01',
        '1947-03-01',
      ])
    } finally {
      vi.useRealTimers()
    }
  })
})
