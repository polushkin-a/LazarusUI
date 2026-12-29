// The hooks of the time field, the range calendar and the range field.
import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DayRange } from '../dayrange'
import { useRangeCalendar, useRangeField, useTimeField } from '../react'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('useTimeField', () => {
  it('makes a time of the text, or says what is wrong with it', () => {
    const onChange = vi.fn()
    const { result } = renderHook(() => useTimeField({ onChange, locale: 'en-US', max: '20:00', step: 30 }))
    const enter = (text: string) => {
      act(() => result.current.type(text))
      act(() => result.current.read())
      return [result.current.value, result.current.text, result.current.problem]
    }
    expect(enter('230p')).toEqual(['14:30', '2:30 PM', undefined])
    expect(enter('9 pm')).toEqual(['', '9 pm', 'range'])
    expect(enter('late')).toEqual(['', 'late', 'format'])
    act(() => result.current.put('08:00'))
    expect([result.current.text, result.current.problem]).toEqual(['8:00 AM', undefined])
    expect(onChange.mock.calls.flat()).toEqual(['14:30', '', '08:00'])
  })

  it('is held against the limits of now: a time it has at once, a typed one when it is read again', () => {
    const onChange = vi.fn()
    const { result, rerender } = renderHook(({ min }) => useTimeField({ step: 30, locale: 'en-GB', min, onChange }), {
      initialProps: { min: '10:00' },
    })
    act(() => result.current.type('09:00'))
    act(() => result.current.read())
    expect(result.current.problem).toBe('range')
    rerender({ min: '08:00' })
    // As the field says, until the text is read again.
    expect([result.current.problem, result.current.now.problem]).toEqual(['range', 'range'])
    act(() => result.current.read())
    expect([result.current.value, result.current.problem, onChange.mock.calls]).toEqual([
      '09:00',
      undefined,
      [['09:00']],
    ])
    rerender({ min: '11:00' })
    expect(result.current.now).toEqual({ value: '09:00', problem: 'range' })
  })

  it('lists its times, open at the chosen one, else at the present one', () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 1, 9, 40) })
    const { result } = renderHook(() =>
      useTimeField({ locale: 'de', min: '09:00', max: '11:00', step: 60, isTimeDisabled: (t) => t === '10:00' }),
    )
    expect(result.current.list()).toEqual({
      options: [
        { value: '09:00', label: '09:00', disabled: false },
        { value: '10:00', label: '10:00', disabled: true },
        { value: '11:00', label: '11:00', disabled: false },
      ],
      at: '11:00',
    })
    act(() => result.current.put('09:00'))
    expect(result.current.list().at).toBe('09:00')
  })

  it('a time given with its seconds has none, and what is no time stays as it is', () => {
    const value = (defaultValue: string) =>
      renderHook(() => useTimeField({ defaultValue, locale: 'de', step: 30 })).result.current.value
    expect([value('14:30:45'), value('14:30'), value('noon'), value('')]).toEqual(['14:30', '14:30', 'noon', ''])
  })
})

describe('useRangeCalendar', () => {
  type Props = Parameters<typeof useRangeCalendar>[0]
  const setup = (props: Props = {}) => {
    const onChange = vi.fn()
    const hook = renderHook((p: Props) => useRangeCalendar({ onChange, locale: 'en-GB', ...p }), {
      initialProps: { defaultValue: ['2026-03-10', '2026-03-12'], ...props },
    })
    const now = () => hook.result.current
    const shown = () =>
      now()
        .weeks.flat()
        .filter((day) => now().part(day).within)
        .map((day) => day.slice(5))
    return { ...hook, now, shown, onChange }
  }

  it('takes the two ends in any order, and shows how far the range would go', () => {
    const { now, shown, onChange } = setup()
    expect([shown(), now().started]).toEqual([['03-10', '03-11', '03-12'], false])
    act(() => now().pick('2026-03-20'))
    expect([shown(), now().started, onChange.mock.calls]).toEqual([['03-20'], true, []])
    act(() => now().hover('2026-03-18'))
    expect(shown()).toEqual(['03-18', '03-19', '03-20'])
    expect(now().part('2026-03-18')).toEqual({ from: true, to: false, within: true })
    act(() => now().pick('2026-03-18'))
    expect([onChange.mock.calls, now().started]).toEqual([[[['2026-03-18', '2026-03-20']]], false])
    // one day
    act(() => now().pick('2026-03-05'))
    act(() => now().pick('2026-03-05'))
    expect([now().value, now().part('2026-03-05')]).toEqual([
      ['2026-03-05', '2026-03-05'],
      { from: true, to: true, within: true },
    ])
  })

  it('the month on show stays when the range began in another one', () => {
    const { now } = setup()
    act(() => now().pick('2026-03-28'))
    act(() => void now().goTo('2026-04-02'))
    act(() => now().pick('2026-04-05'))
    expect([now().value, now().month]).toEqual([['2026-03-28', '2026-04-05'], '2026-04'])
  })

  it('doesn’t go over a day that can’t be picked: a pick past it begins anew', () => {
    const isDayDisabled = (day: string) => day === '2026-03-10'
    const { now, shown, onChange } = setup({ defaultValue: undefined, max: '2026-03-20', isDayDisabled })
    act(() => void now().goTo('2026-03-01'))
    act(() => now().pick('2026-03-10'))
    act(() => now().pick('2026-03-21'))
    expect(now().started).toBe(false)
    act(() => now().pick('2026-03-08'))
    act(() => now().hover('2026-03-12'))
    expect(shown()).toEqual(['03-08'])
    act(() => now().pick('2026-03-12'))
    expect([shown(), onChange.mock.calls]).toEqual([['03-12'], []])
    const across = setup({ isDayDisabled, acrossDisabled: true })
    act(() => across.now().pick('2026-03-08'))
    act(() => across.now().pick('2026-03-12'))
    expect(across.now().value).toEqual(['2026-03-08', '2026-03-12'])
  })

  it('forgets a range that was begun, by itself and when one comes from outside', () => {
    const { now, rerender, shown } = setup({ value: ['2026-03-10', '2026-03-12'] })
    act(() => now().pick('2026-03-20'))
    let had = false
    act(() => void (had = now().drop()))
    expect([had, shown()]).toEqual([true, ['03-10', '03-11', '03-12']])
    act(() => void (had = now().drop()))
    expect(had).toBe(false)
    act(() => now().pick('2026-03-20'))
    rerender({ value: ['2026-05-01', '2026-05-02'] })
    expect([now().started, now().month]).toEqual([false, '2026-05'])
  })

  it('a begun range whose first day can no longer be picked is begun anew', () => {
    const day = (d: string) => d === '2026-03-10'
    for (const limits of [{ min: '2026-03-11' }, { isDayDisabled: day }]) {
      const { now, rerender, onChange, unmount } = setup({ defaultValue: ['', ''] })
      act(() => now().pick('2026-03-10'))
      rerender({ defaultValue: ['', ''], ...limits })
      expect([now().started, now().part('2026-03-10').from]).toEqual([false, false])
      // It is forgotten: with the old limits again nothing is begun either.
      rerender({ defaultValue: ['', ''] })
      expect([now().started, now().part('2026-03-10').from]).toEqual([false, false])
      act(() => now().pick('2026-03-12'))
      expect([now().started, onChange.mock.calls]).toEqual([true, []])
      act(() => now().pick('2026-03-14'))
      expect(onChange.mock.calls).toEqual([[['2026-03-12', '2026-03-14']]])
      unmount()
    }
  })

  it('with one end given, a pick is the other', () => {
    const { now, onChange, shown } = setup({ value: ['', '2026-03-12'] })
    expect([now().started, now().month, shown()]).toEqual([true, '2026-03', ['03-12']])
    act(() => now().pick('2026-03-10'))
    expect(onChange.mock.calls).toEqual([[['2026-03-10', '2026-03-12']]])
    expect(setup({ defaultValue: undefined }).shown()).toEqual([])
  })
})

describe('useRangeField', () => {
  type Props = Parameters<typeof useRangeField>[0]
  const setup = (props: Props = {}) => {
    const onChange = vi.fn()
    const hook = renderHook((p: Props) => useRangeField({ onChange, locale: 'de', ...p }), { initialProps: props })
    const now = () => hook.result.current
    const enter = (i: 0 | 1, text: string) => {
      act(() => now().type(i, text))
      act(() => now().read(i))
      return [now().value, now().text, now().problems.map((p) => p ?? '')]
    }
    return { ...hook, now, enter, onChange }
  }

  it('reads each end, and the other again when they go together at last', () => {
    const { now, enter, onChange } = setup()
    act(() => now().read(0))
    expect(onChange).not.toHaveBeenCalled()
    expect(enter(0, '10.3.26')).toEqual([
      ['2026-03-10', ''],
      ['10.03.2026', ''],
      ['', ''],
    ])
    expect(enter(1, '5.3.26')).toEqual([
      ['2026-03-10', ''],
      ['10.03.2026', '5.3.26'],
      ['', 'order'],
    ])
    expect(enter(0, '1.3.26')).toEqual([
      ['2026-03-01', '2026-03-05'],
      ['01.03.2026', '05.03.2026'],
      ['', ''],
    ])
    expect(enter(0, 'x')).toEqual([
      ['', '2026-03-05'],
      ['x', '05.03.2026'],
      ['format', ''],
    ])
    expect(enter(1, '')).toEqual([
      ['', ''],
      ['x', ''],
      ['format', ''],
    ])
    act(() => now().type(1, '7'))
    act(() => now().type(0, '8'))
    expect([now().text, now().problems]).toEqual([
      ['8', '7'],
      [undefined, undefined],
    ])
    act(() => now().reset())
    expect([now().text, onChange.mock.calls.length]).toEqual([['', ''], 4])
  })

  it('an end that new limits leave out is no part of a new range: it stays there with what is wrong', () => {
    const { enter, rerender, onChange } = setup()
    enter(0, '10.3.26')
    rerender({ min: '2026-03-11' })
    expect(enter(1, '12.3.26')).toEqual([
      ['', '2026-03-12'],
      ['10.03.2026', '12.03.2026'],
      ['range', ''],
    ])
    expect(onChange.mock.lastCall).toEqual([['', '2026-03-12']])
    expect(enter(0, '11.3.26')[0]).toEqual(['2026-03-11', '2026-03-12'])
  })

  it('says what the text would be read as while it is typed', () => {
    const { now, enter } = setup({ defaultValue: ['2026-03-01', '2026-03-05'], max: '2026-03-20' })
    const typed = (i: 0 | 1, text: string) => {
      act(() => now().type(i, text))
      return [now().now.value, now().now.problems.map((p) => p ?? ''), now().problems.filter(Boolean)]
    }
    expect(typed(1, '7.3.26')).toEqual([['2026-03-01', '2026-03-07'], ['', ''], []])
    expect(typed(1, '7.4.26')).toEqual([['2026-03-01', ''], ['', 'range'], []])
    enter(1, '31.2.26')
    expect(now().now).toEqual({ value: ['2026-03-01', ''], problems: [undefined, 'format'] })
    expect(typed(0, '2.3.26')).toEqual([['2026-03-02', ''], ['', 'format'], ['format']])
  })

  it('a range picked or set from outside takes the place of what was typed', () => {
    const { now, enter, rerender, onChange } = setup({ value: ['2026-03-01', '2026-03-05'] })
    enter(1, 'x')
    expect(onChange.mock.calls).toEqual([[['2026-03-01', '']]])
    rerender({ value: ['2026-03-01', ''] })
    expect(now().text).toEqual(['01.03.2026', 'x'])
    rerender({ value: ['2026-03-02', ''] })
    expect([now().text, now().problems[1]]).toEqual([['02.03.2026', 'x'], 'format'])
    act(() => now().type(0, '9'))
    rerender({ value: ['2026-03-02', '2026-03-04'] })
    expect([now().text, now().problems]).toEqual([
      ['9', '04.03.2026'],
      [undefined, undefined],
    ])
    act(() => now().put(['2026-03-02', '2026-03-04'] as DayRange))
    expect([now().text[0], onChange.mock.calls.length]).toEqual(['02.03.2026', 1])
    act(() => now().put(['2026-04-01', '2026-04-04']))
    expect(onChange.mock.lastCall).toEqual([['2026-04-01', '2026-04-04']])
  })
})
