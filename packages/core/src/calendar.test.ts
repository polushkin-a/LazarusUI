import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  addDays,
  addMonths,
  dayNumber,
  dayParts,
  formatDay,
  isoDay,
  monthWeeks,
  startOfWeek,
  today,
  utcToday,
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
    // Checked against ICU's own data: the UAE and Australia begin on Monday, Iceland on Sunday, the Maldives on Friday.
    expect(['en-AE', 'en-AU', 'is-IS', 'en-MV'].map((l) => weekStartOf(l))).toEqual([1, 1, 0, 5])
  })

  it('writes a day the way the locale does, in the Gregorian calendar', () => {
    expect([formatDay('2026-03-01', 'de'), formatDay('2026-03-01', 'en-US')]).toEqual(['01.03.2026', '03/01/2026'])
    expect(formatDay('2026-03-01', 'th', { year: 'numeric' })).toContain('2026')
    expect(formatDay('2026-03-01', 'en', { month: 'long', year: 'numeric' })).toBe('March 2026')
  })

  it('today by the world’s clock', () => {
    expect(utcToday(new Date('2026-03-01T23:59:59Z'))).toBe('2026-03-01')
    expect(utcToday()).toMatch(/^\d{4}-\d\d-\d\d$/)
  })

  it('the number of a day alone, without the words some locales add', () => {
    expect([dayNumber('2026-03-01', 'ja'), dayNumber('2026-03-12', 'ar-EG')]).toEqual(['1', '١٢'])
  })
})
