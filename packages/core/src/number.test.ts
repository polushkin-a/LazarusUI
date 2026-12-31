import { describe, expect, it } from 'vitest'
import { numberOf, parseNumber, readNumber, stepNumber, writeNumber } from './number'
import { endLimits, endsOf, moveEnd, nearestEnd } from './range'
import { ruler } from './ruler'
import { matchesText } from './search'

describe('parseNumber', () => {
  it.each([
    ['1,234.5', 'en', 1234.5],
    ['1,234', 'en', 1234],
    ['12,34,567', 'en-IN', 1234567],
    ['1,5', 'en', 1.5],
    ['1,2345', 'en', 1.2345],
    ['- 0,25 kg', 'en', -0.25],
    ['1,', 'en', 1],
    ['0,125', 'en', 0.125],
    ['1234,567', 'en', 1234.567],
    ['1234.567', 'de', 1234.567],
    ['1.234.567', 'de', 1234567],
    ['-1,234 kg', 'en', -1234],
    ['.5', 'en', 0.5],
    ['1.234,5', 'de', 1234.5],
    ['1234.5', 'de', 1234.5],
    ['1.234', 'de', 1234],
    ['1.5', 'de', 1.5],
    ['0.125', 'de', 0.125],
    ['1\u202f234,5', 'fr', 1234.5],
    ['1 234 567', 'ru', 1234567],
    ["1'234.5", 'de-CH', 1234.5],
    ['−12', 'en', -12],
    ['- 3 kg', 'en', -3],
    ['١٢٣٫٥', 'ar-EG', 123.5],
    ['١٬٢٣٤٫٥', 'ar-EG', 1234.5],
    ['۱٬۲۳۴٬۵۶۷', 'fa', 1234567],
    // A decimal point typed where a space sets thousands apart, and thousands copied from elsewhere.
    ['1.234', 'ru', 1.234],
    ['1.234', 'fr', 1.234],
    ['1,234', 'ru', 1.234],
    ['1.234.567', 'ru', 1234567],
    ['1,234', 'de-CH', 1.234],
    // Both marks: the locale's own is the decimal one, unless there are more of it.
    ['1.234,5', 'ru', 1234.5],
    ['12.345,67', 'pt-BR', 12345.67],
    ['1.234,5', 'en', 1.2345],
    ['1.234,56', 'en', 1.23456],
    ['1,234.56', 'de', 1.23456],
    ['1,234,567.8', 'de', 1234567.8],
    ['1.234.567,8', 'en', 1234567.8],
    ['1.234.567', 'en', 1234567],
    ['1,234,567', 'de', 1234567],
    ['1.234,56', 'ar-EG', 1.23456],
    ['\u200e-\u200e۱٬۲۳۴٫۵', 'ps', -1234.5],
    // Marks that are no part of the number.
    ['ca. 1,234', 'en', 1234],
    ['1,234.', 'en', 1234],
    ['1.2.3', 'en', 1.2],
    ['', 'en', null],
    ['abc', 'en', null],
  ])('%s (%s)', (text, locale, n) => {
    expect(parseNumber(text, locale)).toBe(n)
  })
})

describe('a number the field wrote, being edited', () => {
  it.each([
    ['1,2345', 'en', 12345],
    ['1,23', 'en', 123],
    ['1.2345', 'de', 12345],
    ['1.23,5', 'de', 123.5],
    ['1\u202f2345', 'fr', 12345],
    ['1’23', 'de-CH', 123],
    ['١٬٢٣٤٥', 'ar-EG', 12345],
  ])('%s (%s): the marks between thousands mean nothing', (text, locale, n) => {
    expect(parseNumber(text, locale, true)).toBe(n)
  })
})

describe('numberOf', () => {
  it('reads back what String wrote in any locale, and a comma of the reader', () => {
    expect(['1.234', '7,5', '-3', '1,234', '', ' ', 'x'].map((t) => numberOf(t, 'de'))).toEqual([
      1.234,
      7.5,
      -3,
      1.234,
      null,
      null,
      null,
    ])
    expect(numberOf('7,5', 'en')).toBe(7.5)
    expect([numberOf('Infinity'), numberOf('-Infinity')]).toEqual([null, null])
  })
})

describe('a number field', () => {
  it('writes, reads and steps', () => {
    expect([writeNumber(null, {}), writeNumber(1234.56789, { locale: 'de' })]).toEqual(['', '1.234,56789'])
    expect(writeNumber(2, { locale: 'en', format: { minimumFractionDigits: 2 } })).toBe('2.00')
    // an explicit undefined is no limit on the decimals, like leaving it out
    expect(writeNumber(1.23456, { locale: 'en', format: { maximumFractionDigits: undefined } })).toBe('1.23456')
    const o = { locale: 'en', min: 0, max: 100 }
    expect(['', 'x', '-5', '500', '1.256'].map((t) => readNumber(t, 7, o))).toEqual([null, 7, 0, 100, 1.256])
    expect(readNumber('1.256', 7, { ...o, format: { maximumFractionDigits: 1 } })).toBe(1.3)
    expect([stepNumber(0.1, 0.2, 0, 1), stepNumber(null, 1, 5, 9), stepNumber(null, -1, -9, 9)]).toEqual([0.3, 5, 0])
  })
})

describe('range', () => {
  it('says how far an end can go, without the noise of decimals', () => {
    const l = { ruler: ruler({ min: 0, max: 1, step: 0.1 }), gap: 0.2 }
    expect([endLimits([0.1, 0.8], 0, l), endLimits([0.1, 0.8], 1, l)]).toEqual([
      [0, 0.6],
      [0.3, 1],
    ])
    expect(moveEnd([0.1, 0.8], 1, 0, l)).toEqual([0.1, 0.3])
  })

  const lim = { ruler: ruler({ min: 0, max: 100, step: 5 }) }
  it('the ends stand within the limits, the lower one first', () => {
    const at = (a: number, b: number) => endsOf([a, b], lim.ruler)
    expect([at(20, 60), at(60, 20), at(-9, 500), at(500, 90)]).toEqual([
      [20, 60],
      [20, 60],
      [0, 100],
      [90, 100],
    ])
  })
  it('an end moves on the step grid and stops at the other one', () => {
    expect(moveEnd([20, 60], 0, 33, lim)).toEqual([35, 60])
    expect(moveEnd([20, 60], 0, 90, lim)).toEqual([60, 60])
    expect(moveEnd([20, 60], 1, 0, { ...lim, gap: 10 })).toEqual([20, 30])
    expect(moveEnd([20, 60], 1, 500, lim)).toEqual([20, 100])
    expect(moveEnd([95, 98], 1, 100, { ...lim, gap: 10 })).toEqual([95, 98])
  })
  it('an end stops only where the ruler lets it, though the gap ends between two such places', () => {
    const marks = { ruler: ruler({ min: 0, max: 100, step: null, marks: [0, 50, 100] }), gap: 10 }
    expect(moveEnd([0, 100], 0, 100, marks)).toEqual([50, 100])
    expect(moveEnd([0, 100], 1, 0, marks)).toEqual([0, 50])
    expect(moveEnd([0, 50], 0, 50, { ...marks, gap: 60 })).toEqual([0, 50])
    expect(moveEnd([20, 63], 0, 63, lim)).toEqual([60, 63])
    expect(moveEnd([22, 60], 1, 21, { ...lim, gap: 1 })).toEqual([22, 25])
    // No such place in the room that is left.
    expect(moveEnd([0, 95], 1, 95, { ruler: ruler({ min: 0, max: 100, step: 50 }), gap: 98 })).toEqual([0, 100])
    expect(moveEnd([5, 95], 0, 50, { ruler: ruler({ min: 1, max: 100, step: null, marks: [90] }), gap: 30 })).toEqual([
      5, 95,
    ])
  })
  it('a press takes the nearer end', () => {
    expect(nearestEnd([-3.7, -3.6], -3.65)).toBe(0)
    expect([10, 40, 41, 90].map((v) => nearestEnd([20, 60], v))).toEqual([0, 0, 1, 1])
    expect([10, 50, 90].map((v) => nearestEnd([50, 50], v))).toEqual([0, null, 1])
  })
})

it('matchesText: any case, no accents, words in any order', () => {
  expect(matchesText('São Paulo', 'sao')).toBe(true)
  expect(matchesText('Ёлка зелёная', 'зелен елка')).toBe(true)
  expect(matchesText('Berlin', 'bern')).toBe(false)
  expect(matchesText('Berlin', '')).toBe(true)
})
