import { afterEach, describe, expect, it, vi } from 'vitest'
import { dayOrder, parseDay, readDay, typeDay, writeDay } from './datetext'

afterEach(() => void vi.restoreAllMocks())
const DAY = '2026-03-01'

describe('a date written', () => {
  it('knows the order of the parts', () => {
    const orders = ['de', 'en-US', 'sv', 'ar-EG'].map((locale) => dayOrder({ locale }).order.join(''))
    expect(orders).toEqual(['dmy', 'mdy', 'ymd', 'dmy'])
    expect(dayOrder({ locale: 'de' }).pattern).toBe('dd.mm.yyyy')
    vi.spyOn(Intl, 'DateTimeFormat').mockImplementation(
      class {
        format = () => '?'
      } as never,
    )
    expect(dayOrder({ locale: 'de-LI' })).toEqual({ order: ['y', 'm', 'd'], pattern: 'yyyy-mm-dd', named: false })
  })

  it('by the locale, or by a pattern', () => {
    expect(writeDay(DAY, { locale: 'de' })).toBe('01.03.2026')
    // What is no ISO day stays as it is: it must not read as another date.
    for (const format of [undefined, 'd.M.yyyy'])
      expect(writeDay('2026-03-01T10:00Z', { locale: 'de', format })).toBe('2026-03-01T10:00Z')
    const by = (format: string, locale = 'en') => writeDay(DAY, { locale, format })
    expect([by('d/M/yy'), by('yyyy-MM-dd'), by('dd.mm.yyyy')]).toEqual(['1/3/26', '2026-03-01', '01.03.2026'])
    expect([by('d MMM yyyy'), by('MMMM d, yyyy')]).toEqual(['1 Mar 2026', 'March 1, 2026'])
    expect([by('d MMMM yyyy', 'ru'), by("d 'de' MMMM 'de' yyyy", 'es')]).toEqual(['1 марта 2026', '1 de marzo de 2026'])
    expect(by('dd.MM.yyyy', 'ar-EG')).toBe('٠١.٠٣.٢٠٢٦')
    expect(writeDay('0026-03-01', { format: 'd.M.yyyy', locale: 'en' })).toBe('1.3.0026')
  })

  it.each(['zh', 'ja', 'ko', 'vi', 'fi', 'es', 'hu'])('%s: a month by its name keeps which month it is', (locale) => {
    for (const month of ['MMM', 'MMMM'])
      for (const day of ['2026-03-01', '2026-12-25']) {
        const format = `d ${month} yyyy`
        expect(parseDay(writeDay(day, { locale, format }), { locale, format }), format).toBe(day)
      }
  })

  it.each(['th', 'lo', 'my', 'mn', 'de', 'ru', 'ca', 'br'])(
    '%s: no two months read the same, and each is read back',
    (locale) => {
      for (const month of ['MMM', 'MMMM']) {
        const format = `d ${month} yyyy`
        const days = Array.from({ length: 12 }, (_, i) => `2026-${String(i + 1).padStart(2, '0')}-05`)
        const texts = days.map((day) => writeDay(day, { locale, format }))
        expect(new Set(texts).size, format).toBe(12)
        expect(texts.map((text) => parseDay(text, { locale, format }))).toEqual(days)
      }
    },
  )

  it('a word that names no month, or could be two, makes no date', () => {
    const by = (text: string, locale: string) => parseDay(text, { locale, format: 'd MMMM yyyy' })
    expect([by('5 foo 2026', 'en'), by('5 сарын 2026', 'mn'), by('5 septem 2026', 'en')]).toEqual([
      null,
      null,
      '2026-09-05',
    ])
  })

  it('a name of more than one word, or with full stops in it, is written whole', () => {
    const by = (locale: string, format: string) => writeDay('2026-11-05', { locale, format })
    expect([by('th', 'd MMM yyyy'), by('mn', 'd MMMM yyyy')]).toEqual(['5 พ.ย. 2026', '5 арван нэгдүгээр сар 2026'])
    expect([parseDay('5 พย 2026', { locale: 'th' }), parseDay('5 พ.ย.2026', { locale: 'th' })]).toEqual([
      '2026-11-05',
      '2026-11-05',
    ])
  })

  it('a name with nothing between it and the numbers is read back', () => {
    for (const locale of ['th', 'lo', 'am', 'hi', 'ta', 'fa', 'en', 'de', 'ru', 'ar', 'fr'])
      for (const format of ['ddMMMyyyy', 'ddMMMMyyyy', 'yyyyMMMdd'])
        for (let m = 1; m <= 12; m++) {
          const day = `2026-${String(m).padStart(2, '0')}-05`
          const text = writeDay(day, { locale, format })
          expect([locale, text, parseDay(text, { locale, format })]).toEqual([locale, text, day])
        }
  })

  it('a pattern that is no whole date is passed over', () => {
    for (const format of ['MM/yyyy', 'd d M yyyy', ''])
      expect(writeDay(DAY, { locale: 'de', format })).toBe('01.03.2026')
  })

  it('the pattern of a placeholder', () => {
    expect(dayOrder({ format: 'yyyy/MM/dd' })).toEqual({ order: ['y', 'm', 'd'], pattern: 'yyyy/mm/dd', named: false })
    expect(dayOrder({ format: "d 'de' MMM yy" })).toEqual({
      order: ['d', 'm', 'y'],
      pattern: 'd de mmm yy',
      named: true,
    })
  })
})

describe('a date typed', () => {
  const de = (text: string) => parseDay(text, { locale: 'de' })

  it('three numbers in the order of the locale or the pattern, or an ISO date', () => {
    expect([de('1.3.2026'), de('01 03 2026'), de(DAY)]).toEqual([DAY, DAY, DAY])
    expect([parseDay('3/1/2026', { locale: 'en-US' }), parseDay('٠١/٠٣/٢٠٢٦', { locale: 'ar-EG' })]).toEqual([DAY, DAY])
    expect(parseDay('26-3-1', { locale: 'en-US', format: 'yy-MM-dd' })).toBe(DAY)
    expect([de('31.2.2026'), de('1.3.'), parseDay('tomorrow'), de('')]).toEqual([null, null, null, null])
    // a year half typed (three digits), not year 202 AD
    expect(de('01.03.202')).toBeNull()
  })

  it('digits alone, as a keypad gives them', () => {
    expect([de('01032026'), de('010326'), de('20260301')]).toEqual([DAY, DAY, DAY])
    expect(parseDay('03012026', { locale: 'en-US' })).toBe(DAY)
    expect([de('99999999'), de('0103'), de('01032026 x')]).toEqual([null, null, null])
  })

  it('a month by its name, in full or by its first letters', () => {
    const en = { locale: 'en-US' }
    expect([parseDay('1 March 2026', en), parseDay('mar 1, 2026', en), parseDay('2026 March 1', en)]).toEqual([
      DAY,
      DAY,
      DAY,
    ])
    expect([parseDay('1 марта 2026', { locale: 'ru' }), parseDay('1 de marzo 26', { locale: 'es' })]).toEqual([
      DAY,
      DAY,
    ])
    // Two months begin with these letters, and none with those.
    expect([parseDay('1 jui 2026', { locale: 'fr' }), parseDay('1 xyz 2026', en)]).toEqual([null, null])
  })

  it('a two-digit year is near today', () => {
    vi.useFakeTimers({ now: new Date(2026, 5, 1) })
    try {
      expect([de('1.3.27'), de('1.3.46'), de('1.3.47')]).toEqual(['2027-03-01', '2046-03-01', '1947-03-01'])
    } finally {
      vi.useRealTimers()
    }
  })

  it('a field reads a day, or says what is wrong with it', () => {
    const o = { locale: 'de', min: '2026-03-02', max: '2026-03-30', isDayDisabled: (d: string) => d === '2026-03-05' }
    expect(['2.3.2026', '1.3.2026', '31.3.2026', '5.3.2026', 'x'].map((t) => readDay(t, o))).toEqual([
      { value: '2026-03-02' },
      { problem: 'range' },
      { problem: 'range' },
      { problem: 'range' },
      { problem: 'format' },
    ])
    // The year first is an ISO date, but where the field itself writes the day next.
    expect(readDay('2026/1/3', { locale: 'de', format: 'yyyy/dd/MM' })).toEqual({ value: '2026-03-01' })
    expect(readDay('2026-02-01', { locale: 'ky' })).toEqual({ value: '2026-01-02' })
    expect(readDay('2026-02-01', { locale: 'de' })).toEqual({ value: '2026-02-01' })
  })
})

describe('a date being typed', () => {
  /** Types character by character, as a field does. */
  const type = (keys: string, format: Parameters<typeof typeDay>[2]) =>
    [...keys].reduce((text, key) => typeDay(text + key, text, format), '')

  it('digits alone bring what stands between the parts', () => {
    expect(type('01032026', { locale: 'de' })).toBe('01.03.2026')
    expect(type('03012026', { locale: 'en-US' })).toBe('03/01/2026')
    expect(type('20260301', { format: 'yyyy-MM-dd' })).toBe('2026-03-01')
    expect(type('010326', { format: 'd/M/yy' })).toBe('01/03/26')
    expect(type('01032026', { locale: 'bg' })).toMatch(/^01\.03\.2026/)
    expect(type('٠١٠٣٢٠٢٦', { locale: 'ar-EG' })).toMatch(/^٠١\D+٠٣\D+٢٠٢٦$/)
  })

  it('marks of one’s own, a deleted, changed or pasted text and month names stay as they are', () => {
    const de = { locale: 'de' }
    expect([type('1.3.2026', de), type('01.03.2026', de)]).toEqual(['1.3.2026', '01.03.2026'])
    expect([typeDay('01.0', '01.03', de), typeDay('011.03', '01.03', de), typeDay('01032026', '', de)]).toEqual([
      '01.0',
      '011.03',
      '01032026',
    ])
    expect(type('01.03.202600', de)).toBe('01.03.202600')
    // No marks to put, or words among them.
    for (const format of ['d MMM yyyy', "'on' d/M/yy", "d 'de' M yy", 'ddMMyyyy'])
      expect(type('0103', { format })).toBe('0103')
  })
})
