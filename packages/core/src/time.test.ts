import { describe, expect, it } from 'vitest'
import {
  clock,
  minutesOf,
  nearestTime,
  nowTime,
  parseTime,
  readTime,
  timeOff,
  timePattern,
  timesOf,
  writeTime,
} from './time'

describe('a time', () => {
  it('is hours and minutes, with seconds or without', () => {
    expect(['00:00', '14:30', '23:59:59', '24:00', '9:30', '14:60', '14:3', '', undefined].map(minutesOf)).toEqual([
      ...[0, 870, 1439],
      ...[null, null, null, null, null, null],
    ])
    expect(['14:30:', '14:30:xx', '14:30:60', '14:30:59.125'].map(minutesOf)).toEqual([null, null, null, 870])
    // As databases and APIs give it, with a zone.
    expect(['14:30:00Z', '14:30:00+02:00', '14:30:00.5-03', '14:30:00+2'].map(minutesOf)).toEqual([870, 870, 870, null])
    expect([0, 545, 1439, 1500].map(clock)).toEqual(['00:00', '09:05', '23:59', '01:00'])
    expect(nowTime(new Date(2026, 2, 1, 7, 4))).toBe('07:04')
  })

  it('is written the locale’s way, or with the hours asked for', () => {
    const at = (time: string, locale: string, hour12?: boolean) => writeTime(time, { locale, hour12 })
    expect([at('14:30', 'en-US'), at('14:30', 'de'), at('14:30', 'ko')]).toEqual(['2:30 PM', '14:30', '오후 2:30'])
    expect([at('00:05', 'en-US', false), at('14:30:15', 'de', true)]).toEqual(['00:05', '2:30 PM'])
    expect([at('09:30', 'en-GB'), at('09:30', 'es'), at('09:30', 'de', true)]).toEqual(['09:30', '9:30', '9:30 AM'])
    // the space is a plain one in every engine
    expect(at('09:00', 'en-US').charCodeAt(4)).toBe(32)
    expect(at('soon', 'de')).toBe('soon')
  })

  it('shows how to type it', () => {
    const way = (locale: string, hour12?: boolean) => timePattern({ locale, hour12 })
    expect(way('de')).toEqual({ pattern: 'hh:mm', named: false })
    expect(way('da').pattern).toBe('hh.mm')
    expect(way('en-US')).toEqual({ pattern: 'hh:mm AM', named: true })
    expect(way('en-US', false)).toEqual({ pattern: 'hh:mm', named: false })
    expect(way('ar-EG').pattern).toBe('hh:mm ص')
  })
})

describe('a typed time', () => {
  it.each([
    ...[
      ['14:30', '14:30'],
      ['1430', '14:30'],
      ['930', '09:30'],
      ['9.5', '09:05'],
      ['14 h 30', '14:30'],
    ],
    ...[
      ['9', '09:00'],
      ['0', '00:00'],
      ['14:30:15', '14:30'],
      ['14:30 Uhr', '14:30'],
      ['٩:٣٠', null],
    ],
    ...[
      ['2 pm', '14:00'],
      ['2:30 p.m.', '14:30'],
      ['230p', '14:30'],
      ['12 AM', '00:00'],
      ['12pm', '12:00'],
    ],
    ...[
      ['14:30 PM', '14:30'],
      ['0:15 pm', '00:15'],
      ['9 a', '09:00'],
    ],
    ...[
      ['', null],
      ['soon', null],
      ['24:00', null],
      ['12:60', null],
      ['13:40:90', null],
      ['08:25:', null],
      ['09:23:oops', null],
      ['14300', null],
      ['1:2:3:4', null],
      ['1:234', null],
    ],
  ] as [string, string | null][])('%s', (text, time) => {
    expect(parseTime(text, { locale: 'de' })).toBe(time)
  })

  it('reads the words and the digits of the locale, and what it wrote itself', () => {
    expect([parseTime('오후 2:30', { locale: 'ko' }), parseTime('오전 2', { locale: 'ko' })]).toEqual([
      '14:30',
      '02:00',
    ])
    expect(parseTime('9:30')).toBe('09:30')
    for (const locale of ['en-US', 'en-GB', 'fr-CA', 'es', 'ko', 'zh-TW', 'ar-EG', 'fa', 'hi', 'bg', 'fi', 'am'])
      for (const hour12 of [true, false, undefined])
        for (const time of ['00:05', '09:30', '12:00', '14:30', '23:59'])
          expect([locale, parseTime(writeTime(time, { locale, hour12 }), { locale, hour12 })]).toEqual([locale, time])
  })
})

describe('limits', () => {
  const noon = (time: string): boolean => time === '12:00'
  it('hold on both ends; a max before the min is on the next day', () => {
    const off = (min?: string, max?: string) =>
      ['05:00', '06:00', '12:00', '22:00', '23:00'].filter((time) => !timeOff(time, { min, max, isTimeDisabled: noon }))
    expect(off('06:00', '22:00')).toEqual(['06:00', '22:00'])
    expect(off('22:00', '06:00')).toEqual(['05:00', '06:00', '22:00', '23:00'])
    expect([off(undefined, '06:00'), off('22:00', '')]).toEqual([
      ['05:00', '06:00'],
      ['22:00', '23:00'],
    ])
  })

  it('a text is a time, none, or one that can’t be picked', () => {
    const read = (text: string) => readTime(text, { locale: 'de', min: '09:00', isTimeDisabled: noon })
    expect(['10', '8', '12', 'x'].map(read)).toEqual([
      { value: '10:00' },
      { problem: 'range' },
      { problem: 'range' },
      { problem: 'format' },
    ])
  })

  it('a list goes from one to the other by its step', () => {
    expect(timesOf({ min: '09:00', max: '10:15', step: 30 })).toEqual(['09:00', '09:30', '10:00'])
    expect(timesOf({ min: '23:00', max: '00:30', step: 45 })).toEqual(['23:00', '23:45', '00:30'])
    expect(timesOf({ step: 60 })).toHaveLength(24)
    expect([timesOf({ step: 0 }), timesOf({ step: Number.NaN })].map((l) => l.length)).toEqual([1440, 1440])
  })

  it('and opens at a time, or the next one that is free, also past midnight', () => {
    const day = timesOf({ min: '09:00', max: '18:00', step: 30 })
    const at = (time: string, off = noon) => nearestTime(day, time, off)
    expect([at('10:00'), at('10:10'), at('12:00'), at('20:00'), at('')]).toEqual([
      ...['10:00', '10:30', '12:30', '09:00', '09:00'],
    ])
    expect(at('10:00', () => true)).toBeUndefined()
    const night = timesOf({ min: '22:00', max: '06:00', step: 60 })
    expect([nearestTime(night, '03:00', noon), nearestTime(night, '22:30', noon)]).toEqual(['03:00', '23:00'])
  })
})
