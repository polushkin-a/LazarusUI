import { act, cleanup, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ConfigProvider,
  useCalendar,
  type RowPart,
  useCombobox,
  useRows,
  useControlled,
  useDateField,
  useLabels,
  useLocale,
  useNumberField,
  useOpen,
  useStepBack,
  useTable,
} from '../react'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('controlled state', () => {
  it('is the parent’s when given, else its own, and can go back to the default', () => {
    const onChange = vi.fn()
    const own = renderHook(() => useControlled<string>(undefined, 'a', onChange)).result
    act(() => own.current[1]('b'))
    expect(own.current[0]).toBe('b')
    act(() => own.current[2]())
    expect(own.current[0]).toBe('a')
    const given = renderHook(() => useControlled<string>('x', 'a', onChange)).result
    act(() => given.current[1]('y'))
    expect(given.current[0]).toBe('x')
    expect(onChange.mock.calls).toEqual([['b'], ['y']])
  })

  it('a layer says that it opened, once', () => {
    const onOpenChange = vi.fn()
    const { result } = renderHook(() => useOpen(undefined, undefined, onOpenChange))
    act(() => result.current[1](false))
    act(() => result.current[1](true))
    act(() => result.current[1](true))
    expect(onOpenChange.mock.calls).toEqual([[true]])
  })

  it('a layer whose field is turned off closes for good, and says so once', () => {
    const onOpenChange = vi.fn()
    const { result, rerender } = renderHook(({ off }) => useOpen(undefined, true, onOpenChange, off), {
      initialProps: { off: false },
    })
    expect(result.current[0]).toBe(true)
    rerender({ off: true })
    expect(result.current[0]).toBe(false)
    rerender({ off: false })
    expect([result.current[0], onOpenChange.mock.calls]).toEqual([false, [[false]]])
    // One the app holds open stays shut while it is off.
    const given = renderHook(() => useOpen(true, false, onOpenChange, true)).result
    expect([given.current[0], onOpenChange.mock.calls.length]).toEqual([false, 2])
  })
})

describe('config', () => {
  it('words and language: from the component, else the nearest provider, else those above', () => {
    const wrapper = ({ children }: { children: ReactNode }) => (
      <ConfigProvider locale="de" labels={{ calendar: { next: 'Weiter', previous: 'Zurück' } }}>
        <ConfigProvider labels={{ calendar: { next: 'Vor' } }}>{children}</ConfigProvider>
      </ConfigProvider>
    )
    const { result } = renderHook(
      () => ({
        words: useLabels('calendar'),
        own: useLabels('calendar', { next: '→' }),
        at: useLocale(),
        fr: useLocale('fr'),
      }),
      { wrapper },
    )
    expect(result.current.words).toMatchObject({ next: 'Vor', previous: 'Zurück' })
    expect(result.current.own.next).toBe('→')
    expect([result.current.at, result.current.fr]).toEqual(['de', 'fr'])
  })
})

describe('useCalendar', () => {
  it('stays within its limits and picks only a day that is free', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() =>
      useCalendar({
        ...{ defaultValue: '2026-03-10', min: '2026-03-05', max: '2026-04-20', onChange, weekStart: 1 },
        isDayDisabled: (d) => d === '2026-03-12',
      }),
    )
    expect(result.current.month).toBe('2026-03')
    expect([result.current.hasMonth(-1), result.current.hasMonth(1), result.current.hasMonth(2)]).toEqual([
      false,
      true,
      false,
    ])
    let to = ''
    act(() => void (to = result.current.goTo('2026-05-10')))
    expect([to, result.current.on, result.current.value]).toEqual(['2026-04-20', '2026-04-20', '2026-03-10'])
    act(() => void result.current.goTo('2026-01-01'))
    expect(result.current.on).toBe('2026-03-05')
    act(() => result.current.pick('2026-03-12'))
    act(() => result.current.pick('2026-03-13'))
    expect(onChange.mock.calls).toEqual([['2026-03-13']])
    expect([result.current.value, result.current.on]).toEqual(['2026-03-13', '2026-03-13'])
  })

  it('a value past a limit shows the month of the limit; one that is cleared leaves its month on show', () => {
    const at = (value: string) =>
      renderHook(() => useCalendar({ value, min: '2026-03-05', max: '2026-04-20' })).result.current.on
    expect([at('2025-01-01'), at('2027-01-01'), at('2026-04-01')]).toEqual(['2026-03-05', '2026-04-20', '2026-04-01'])
    const { result, rerender } = renderHook(({ value }) => useCalendar({ value }), {
      initialProps: { value: '2020-02-03' },
    })
    rerender({ value: '' })
    expect([result.current.value, result.current.on]).toEqual(['', '2020-02-03'])
  })

  it('shows the month of a value set from outside, today’s without one, and keeps it when the value goes', () => {
    const { result, rerender } = renderHook(({ value }) => useCalendar({ value, locale: 'en-US' }), {
      initialProps: { value: '' },
    })
    expect(result.current.on).toBe(result.current.now)
    expect(result.current.weekStart).toBe(0)
    rerender({ value: '2020-02-03' })
    expect(result.current.month).toBe('2020-02')
    rerender({ value: '' })
    expect(result.current.month).toBe('2020-02')
  })
})

describe('useCalendar whose limits move', () => {
  it('an empty limit, as a cleared date field gives, is none', () => {
    const { result } = renderHook(() => useCalendar({ value: '2026-01-10', min: '', max: '', locale: 'en-US' }))
    expect([result.current.on, result.current.weeks.length]).toEqual(['2026-01-10', 5])
    expect([result.current.hasMonth(-1), result.current.hasMonth(1)]).toEqual([true, true])
  })

  it('can go back to them', () => {
    const { result, rerender } = renderHook(({ min }) => useCalendar({ value: '2026-01-10', min }), {
      initialProps: { min: '2026-01-01' },
    })
    rerender({ min: '2026-06-05' })
    expect([result.current.hasMonth(-1), result.current.hasMonth(1)]).toEqual([false, true])
    act(() => void result.current.goTo('2026-02-10'))
    expect(result.current.on).toBe('2026-06-05')
  })
})

describe('useDateField', () => {
  it('makes a day of the text, or says what is wrong with it', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useDateField({ onChange, locale: 'en-US', max: '2026-12-31' }))
    const enter = (text: string) => {
      act(() => result.current.type(text))
      act(() => result.current.read())
      return [result.current.value, result.current.problem]
    }
    act(() => result.current.read())
    expect(onChange).not.toHaveBeenCalled()
    expect(enter('3/1/2026')).toEqual(['2026-03-01', undefined])
    expect(enter('soon')).toEqual(['', 'format'])
    expect(result.current.text).toBe('soon')
    expect(enter('3/1/2027')).toEqual(['', 'range'])
    act(() => result.current.type('3/1/202'))
    expect(result.current.problem).toBeUndefined()
    act(() => result.current.put('2026-05-05'))
    expect(result.current.text).toBe('05/05/2026')
    act(() => result.current.put('2026-05-05'))
    expect(enter(' ')).toEqual(['', undefined])
    expect(onChange.mock.calls.flat()).toEqual(['2026-03-01', '', '2026-05-05', ''])
    enter('soon')
    act(() => result.current.reset())
    expect([result.current.text, result.current.problem]).toEqual(['', undefined])
  })

  it('writes and reads a pattern of the app, and puts the marks between the digits', () => {
    const { result } = renderHook(() =>
      useDateField({ defaultValue: '2026-01-02', locale: 'en-US', format: 'dd.MM.yyyy' }),
    )
    expect(result.current.text).toBe('02.01.2026')
    act(() => result.current.type(''))
    for (const key of '05032026') act(() => result.current.type(result.current.text + key))
    expect(result.current.text).toBe('05.03.2026')
    act(() => result.current.read())
    expect(result.current.value).toBe('2026-03-05')
  })

  it('a day set from outside replaces what was typed; an emptied value leaves it', () => {
    const { result, rerender } = renderHook(({ value }) => useDateField({ value, locale: 'en-US' }), {
      initialProps: { value: '2026-01-01' },
    })
    act(() => result.current.type('so'))
    rerender({ value: '' })
    expect(result.current.text).toBe('so')
    rerender({ value: '2026-02-02' })
    expect(result.current.text).toBe('02/02/2026')
  })
})

describe('useNumberField', () => {
  it('types, steps, cancels and resets', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useNumberField({ defaultValue: 5, max: 10, locale: 'en-US', onChange }))
    act(() => result.current.type('8'))
    expect([result.current.typing, result.current.now, result.current.text]).toEqual([true, 8, '8'])
    act(() => result.current.cancel())
    expect(result.current.text).toBe('5')
    act(() => result.current.type('99'))
    act(() => result.current.settle())
    expect([result.current.now, result.current.atEnd(1), result.current.atEnd(-1)]).toEqual([10, true, false])
    act(() => result.current.stepTo(1))
    act(() => result.current.stepTo(-1))
    act(() => result.current.reset())
    expect(result.current.now).toBe(5)
    expect(onChange.mock.calls.flat()).toEqual([10, 9])
  })

  it('a number with marks between thousands keeps its size while it is edited', () => {
    const { result } = renderHook(() => useNumberField({ defaultValue: 1234, locale: 'en-US' }))
    const type = (...texts: string[]) => {
      for (const text of texts) act(() => result.current.type(text))
      const { now } = result.current
      act(() => result.current.cancel())
      return now
    }
    expect([type('1,2345'), type('1,23'), type('1,23', '1,2')]).toEqual([12345, 123, 12])
    // Another number in its place reads as it is typed.
    expect([type('1', '1,', '1,5'), type('1,5'), type('1,23', '', '1', '1,', '1,5')]).toEqual([1.5, 1.5, 1.5])
    // One pasted over it too, though it is about as long; a digit changed is an edit.
    expect([type('9.876,5'), type('5,678'), type('1,934')]).toEqual([9.8765, 5678, 1934])
    // …whatever was done to the one before.
    expect([type('1,23', '9.876,5'), type('1,23', '1,2', '7,5'), type('1,2345', '1,234')]).toEqual([9.8765, 7.5, 1234])
  })

  it('a part of it gone at once, or put in, is an edit too; all of it replaced is not, where that is known', () => {
    const { result } = renderHook(() => useNumberField({ defaultValue: 1235, locale: 'en-US' }))
    const type = (text: string, whole?: boolean) => {
      act(() => result.current.type(text, whole))
      const { now } = result.current
      act(() => result.current.cancel())
      return now
    }
    // "35" taken out of "1,235", "67" put at its end, "35" typed over with a 7.
    expect([type('1,2'), type('1,23567'), type('1,27', false)]).toEqual([12, 123567, 127])
    expect([type('1,2', true), type('1,27', true)]).toEqual([1.2, 1.27])
  })

  it('a pasted number is read by the language, over an empty field, a number and an edited one', () => {
    for (const [locale, comma] of Object.entries({
      'en-US': 0,
      'de-CH': 0,
      'en-IN': 0,
      'de-DE': 1,
      'ru-RU': 1,
      'fr-FR': 1,
    }))
      for (const [pasted, expected] of [
        ['9.876,5', comma ? 9876.5 : 9.8765],
        ['9,876.5', comma ? 9.8765 : 9876.5],
      ] as const) {
        const { result, unmount } = renderHook(() => useNumberField({ defaultValue: 1234, locale }))
        const edited = result.current.text.slice(0, -1)
        for (const before of [[''], [], [edited]]) {
          for (const text of [...before, pasted]) act(() => result.current.type(text))
          expect([locale, pasted, before, result.current.now]).toEqual([locale, pasted, before, expected])
          act(() => result.current.cancel())
        }
        unmount()
      }
  })

  it('held down it goes on, and stops when let go, at a limit and with the field', () => {
    vi.useFakeTimers()
    const { result, rerender, unmount } = renderHook(
      (props: { disabled?: boolean; hideButtons?: boolean }) =>
        useNumberField({ defaultValue: 0, min: 0, max: 5, ...props }),
      { initialProps: {} },
    )
    // A render between any two ticks, as in a browser.
    const wait = (ms: number) => {
      for (let left = ms; left > 0; left -= 20) act(() => void vi.advanceTimersByTime(Math.min(left, 20)))
    }
    act(() => result.current.hold(1))
    wait(399)
    expect(result.current.now).toBe(1)
    wait(1 + 60)
    expect(result.current.now).toBe(3)
    act(() => result.current.release())
    wait(1000)
    expect(result.current.now).toBe(3)
    act(() => result.current.hold(1, 60))
    wait(1000)
    expect(result.current.now).toBe(5)
    expect(vi.getTimerCount()).toBe(0)
    act(() => result.current.hold(-1))
    rerender({ disabled: true })
    expect(vi.getTimerCount()).toBe(0)
    rerender({})
    act(() => result.current.hold(-1))
    // The button is gone, and with it the release.
    rerender({ hideButtons: true })
    expect(vi.getTimerCount()).toBe(0)
    act(() => result.current.stepTo(-1))
    expect(result.current.now).toBe(2)
    rerender({})
    act(() => result.current.hold(-1))
    unmount()
    expect(vi.getTimerCount()).toBe(0)
  })

  it('from one end to the other in one step, the button still stops', () => {
    vi.useFakeTimers()
    const { result } = renderHook(() => useNumberField({ defaultValue: 1, min: 0, max: 1 }))
    act(() => result.current.hold(-1))
    act(() => result.current.hold(1))
    expect(result.current.now).toBe(1)
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('useCombobox', () => {
  const options = [
    { value: 'fr', label: 'France', sub: 'Paris' },
    { value: 'de', label: 'Germany' },
    { value: 'xx', label: 'Nowhere', disabled: true },
  ]

  it('finds by the label and the sub, and settles on an option of that name', () => {
    const onChange = vi.fn()
    const onQuery = vi.fn()
    const { result } = renderHook(() =>
      useCombobox({ options, onChange, onQuery, defaultValue: 'de', defaultOpen: true }),
    )
    expect(result.current.text).toBe('Germany')
    act(() => result.current.search('paris'))
    expect(result.current.found.map((o) => o.value)).toEqual(['fr'])
    act(() => result.current.settle())
    expect([result.current.value, result.current.text, result.current.open]).toEqual(['de', 'Germany', false])
    for (const [typed, value] of [
      [' france', 'fr'],
      ['nowhere', 'fr'],
      ['', ''],
    ] as const) {
      act(() => result.current.search(typed))
      act(() => result.current.settle())
      expect(result.current.value).toBe(value)
    }
    expect(onChange.mock.calls.flat()).toEqual(['fr', ''])
    act(() => result.current.setOpen(true))
    act(() => result.current.settle())
    expect(result.current.open).toBe(false)
    act(() => result.current.search('x'))
    act(() => result.current.reset())
    expect([result.current.value, result.current.query]).toEqual(['de', null])
    expect(onQuery.mock.calls.flat()).toEqual(['paris', '', ' france', '', 'nowhere', '', 'x', ''])
  })

  it('remembers the chosen option while a server sends others; the text can be a value', () => {
    const { result, rerender } = renderHook(
      ({ list }) => useCombobox({ options: list, defaultValue: 'fr', filter: false, allowCustom: true }),
      { initialProps: { list: options } },
    )
    act(() => result.current.search('zzz'))
    expect(result.current.found).toHaveLength(3)
    rerender({ list: [] })
    expect(result.current.current?.label).toBe('France')
    act(() => result.current.settle())
    expect([result.current.value, result.current.text, result.current.current]).toEqual(['zzz', 'zzz', undefined])
  })
})

describe('useTable', () => {
  const rows = [
    { id: 'a', name: 'Item 10', at: new Date(2026, 0, 2) },
    { id: 'b', name: 'Item 2', at: null },
    { id: 'c', name: '', at: null },
  ]
  const columns = [
    { key: 'name' },
    { key: 'at' },
    { key: 'id', value: (r: (typeof rows)[number]) => r.id.toUpperCase() },
  ]

  it('sorts, pages and selects', () => {
    const { result } = renderHook(() => useTable({ columns, rows, pageSize: 2, locale: 'en-US' }))
    expect([result.current.keys, result.current.from, result.current.to, result.current.pages]).toEqual([
      ['a', 'b'],
      0,
      2,
      2,
    ])
    act(() => result.current.select('b', true))
    expect([result.current.state, result.current.isSelected('b')]).toEqual(['some', true])
    act(() => result.current.selectPage())
    expect(result.current.state).toBe('all')
    act(() => result.current.setPage(1))
    expect([result.current.keys, result.current.state, result.current.to]).toEqual([['c'], 'none', 3])
    // another order starts from its first page
    act(() => result.current.sortBy('name'))
    expect([result.current.keys, result.current.page]).toEqual([['b', 'a'], 0])
    act(() => result.current.selectPage())
    expect(result.current.state).toBe('none')
  })

  it('writes a cell, and names a row by its first column or its key', () => {
    const { result } = renderHook(() => useTable({ columns, rows, locale: 'en-US' }))
    const { textIn, nameOf } = result.current
    expect(columns.map((c) => textIn(c, rows[0] as (typeof rows)[number]))).toEqual(['Item 10', '1/2/2026', 'A'])
    expect(textIn({ key: 'at' }, rows[1] as (typeof rows)[number])).toBe('')
    expect(rows.map((r) => nameOf(r, r.id))).toEqual(['Item 10', 'Item 2', 'c'])
    expect(result.current.to).toBe(3)
    const bare = renderHook(() => useTable({ columns: [], rows })).result
    expect(bare.current.nameOf(rows[0] as (typeof rows)[number], 'a')).toBe('a')
  })

  it('the same row in two places is two rows, on every page and in every order', () => {
    const [x, y] = [{ name: 'x' }, { name: 'y' }]
    const { result } = renderHook(() => useTable({ columns: [{ key: 'name' }], rows: [y, x, x], pageSize: 2 }))
    expect(result.current.keys).toEqual(['#0', '#1'])
    act(() => result.current.select('#1', true))
    act(() => result.current.sortBy('name'))
    expect([result.current.keys, result.current.shown, result.current.state]).toEqual([['#1', '#2'], [x, x], 'some'])
    act(() => result.current.setPage(1))
    expect([result.current.keys, result.current.shown]).toEqual([['#0'], [y]])
    const texts = renderHook(() => useTable({ columns: [], rows: ['a', 'a'], rowKey: (r) => r })).result
    expect(texts.current.keys).toEqual(['a', 'a'])
  })

  it('an explicit id on another page cannot take the key of a row without one', () => {
    const rows = [{ id: '#1' }, {}, { id: '##1' }]
    const { result } = renderHook(() => useTable({ columns: [], rows, pageSize: 1 }))
    expect(result.current.keys).toEqual(['#1'])
    act(() => result.current.select('#1', true))
    act(() => result.current.setPage(1))
    expect(result.current.state).toBe('none')
    expect(result.current.keys[0]).not.toBe('##1')
  })

  it('leaves the order and the page of rows from a server alone', () => {
    const { result } = renderHook(() =>
      useTable({
        ...{ columns: [{ key: 'name' }], rows: [{ name: 'x' }], total: 11, pageSize: 5, page: 9, manualSort: true },
        ...{ sort: { key: 'name', dir: 'desc' as const }, rowKey: undefined },
      }),
    )
    // past the end is the last page
    expect([result.current.page, result.current.from, result.current.to, result.current.all]).toEqual([2, 10, 11, 11])
    expect(result.current.keys).toEqual(['#10'])
  })
})

describe('useStepBack', () => {
  const box = (key: string, y: number) => ({ key, x: 0, y, w: 1, h: 1 })
  const both = [box('a', 0), box('b', 4)]
  const run = (page: number, off = false) => {
    const setPage = vi.fn()
    const { rerender } = renderHook((items: typeof both) => useStepBack(items, 4, page, setPage, off), {
      initialProps: both,
    })
    return { setPage, rerender }
  }
  it('leaves a page that has emptied for the last one with tiles', () => {
    const { setPage, rerender } = run(1)
    rerender(both.map((b) => ({ ...b }))) // the same places
    expect(setPage).not.toHaveBeenCalled()
    rerender([box('a', 0)])
    expect(setPage.mock.calls).toEqual([[0]])
  })
  it('…also when a key reads like the place of another tile', () => {
    const setPage = vi.fn()
    const { rerender } = renderHook((items: typeof both) => useStepBack(items, 4, 1, setPage, false), {
      initialProps: [box('a', 4), box('b', 0)],
    })
    rerender([box('a:0,4,1,1 b', 0)])
    expect(setPage.mock.calls).toEqual([[0]])
  })
  it('leaves one that more rows per page have emptied', () => {
    const setPage = vi.fn()
    const items = [box('a', 0), box('b', 4), box('c', 8)]
    const { rerender } = renderHook((rows: number) => useStepBack(items, rows, 3, setPage, false), {
      initialProps: 4,
    })
    rerender(8)
    expect(setPage.mock.calls).toEqual([[1]])
  })
  it('stays on one that still has tiles, and while a tile is held', () => {
    const stays = run(0)
    stays.rerender([box('a', 0)])
    const held = run(1, true)
    held.rerender([box('a', 0)])
    expect([stays.setPage.mock.calls, held.setPage.mock.calls]).toEqual([[], []])
  })
})

describe('useRows', () => {
  const keysOf = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `r${from + i}`)
  const use = (keys: string[], limited = true) =>
    renderHook((p: { keys: string[]; limited: boolean }) => useRows({ ...p, guess: 10 }), {
      initialProps: { keys, limited },
    })
  const drawn = (parts: RowPart[]) => parts.flatMap((p) => ('row' in p ? [p.row] : []))
  const total = (parts: RowPart[]) => parts.reduce((sum, p) => sum + ('row' in p ? 10 : p.height), 0)

  it('a short list, and one that does not scroll, are drawn whole', () => {
    const { result, rerender } = use(keysOf(100))
    act(() => result.current.place(500, 50))
    expect([result.current.on, drawn(result.current.parts).length]).toEqual([false, 100])
    rerender({ keys: keysOf(300), limited: false })
    expect([result.current.on, drawn(result.current.parts).length]).toEqual([false, 300])
  })

  it('draws what is in sight with a view more on both sides, and the height stays that of all', () => {
    const { result } = use(keysOf(1000))
    expect(drawn(result.current.parts)).toHaveLength(40) // before the place is known
    for (const [top, first, last] of [
      [0, 0, 23],
      [5000, 488, 527],
      [5010, 488, 527], // a little further on: the same rows
      [99_999, 976, 999],
    ] as const) {
      act(() => result.current.place(top, 100))
      const rows = drawn(result.current.parts)
      expect([rows[0], rows.at(-1), total(result.current.parts)]).toEqual([first, last, 10_000])
    }
  })

  it('a height that has come to be known moves what is below it', () => {
    const { result } = use(keysOf(1000))
    result.current.heights.set('r2', 110)
    act(result.current.redraw)
    expect([result.current.starts[2], result.current.starts[3], result.current.starts[1000]]).toEqual([20, 130, 10_100])
    expect([0, 19, 20, 129, 130, -5, 99_999].map(result.current.rowAt)).toEqual([0, 1, 2, 2, 3, 0, 999])
  })

  it('the row with the focus is drawn above and below the view, once inside it, and not once it is gone', () => {
    const { result, rerender } = use(keysOf(1000))
    const beside = (key: string) => {
      act(() => result.current.setFocus(key))
      const rows = drawn(result.current.parts)
      expect(new Set(rows).size).toBe(rows.length)
      return [rows.slice(0, 4), rows.slice(-4), total(result.current.parts)]
    }
    act(() => result.current.place(5000, 100))
    expect(beside('r3')).toEqual([[2, 3, 4, 488], [524, 525, 526, 527], 10_000])
    expect(beside('r500')).toEqual([[488, 489, 490, 491], [524, 525, 526, 527], 10_000])
    expect(beside('r999')).toEqual([[488, 489, 490, 491], [526, 527, 998, 999], 10_000])
    rerender({ keys: keysOf(900), limited: true })
    expect(drawn(result.current.parts).at(-1)).toBe(527)
  })

  it('forgets the heights of rows that have gone', () => {
    const { result, rerender } = use(keysOf(400))
    for (const k of keysOf(400)) result.current.heights.set(k, 20)
    rerender({ keys: keysOf(150, 300), limited: true })
    expect([result.current.heights.size, result.current.starts[150]]).toEqual([100, 100 * 20 + 50 * 10])
  })
})
