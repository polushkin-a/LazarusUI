// TimePicker, RangeCalendar, DateRangePicker.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { AccessibilityInfo, type TextInputInstance } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { DateRangePicker } from './daterangepicker'
import { RangeCalendar } from './rangecalendar'
import { TimePicker } from './timepicker'

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const input = (i = 0) => document.querySelectorAll('input')[i] as HTMLInputElement
const type = (text: string, i = 0) => fireEvent.change(input(i), { target: { value: text } })
const enter = (text: string, i = 0) => {
  type(text, i)
  fireEvent.keyDown(input(i), { key: 'Enter' })
}
/** A popover shows once its trigger is measured. */
const wait = (ms = 50) => act(() => vi.advanceTimersByTime(ms))

beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 80, 40))
  vi.useFakeTimers({ now: new Date(2026, 2, 1, 9, 40), toFake: ['setTimeout', 'clearTimeout', 'Date'] })
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('TimePicker', () => {
  it('takes a typed time and says what is wrong with others', () => {
    const onChange = vi.fn()
    render(<TimePicker locale="en-US" max="20:00" onChange={onChange} labels={{ range: '[Çļöšéð]' }} />)
    expect([input().placeholder, input().getAttribute('aria-label')]).toEqual(['hh:mm AM', 'Choose a time'])
    enter('230p')
    expect([input().value, onChange.mock.lastCall]).toEqual(['2:30 PM', ['14:30']])
    enter('late')
    expect([screen.queryByText('Not a time'), onChange.mock.lastCall]).toEqual([expect.anything(), ['']])
    type('9 pm')
    fireEvent.blur(input())
    expect(screen.getByText('[Çļöšéð]')).toBeTruthy()
  })

  it('the list opens at the next free time; a pick closes it', () => {
    const onChange = vi.fn()
    const scrollTo = vi.spyOn(HTMLElement.prototype, 'scroll').mockImplementation(() => {})
    render(<TimePicker locale="de" onChange={onChange} isTimeDisabled={(t) => t === '10:00'} />)
    fireEvent.click(button('Choose a time'))
    wait()
    const rows = screen.getAllByRole('option')
    expect([rows.length, rows.filter((r) => r.getAttribute('aria-disabled') === 'true').length]).toEqual([48, 1])
    rows.forEach((row, i) => {
      layout(row, 126, 40, false, i * 42)
    })
    // 10:30, the 22nd row, stands in the middle of the list
    expect(scrollTo.mock.calls).toEqual([[{ top: 21 * 42 - (310 - 40) / 2, left: 0, behavior: 'auto' }]])
    fireEvent.click(screen.getByRole('option', { name: '11:00' }))
    wait(1000)
    expect([onChange.mock.calls, input().value, screen.queryByRole('option')]).toEqual([[['11:00']], '11:00', null])
  })
})

describe('RangeCalendar', () => {
  const chosen = () =>
    [...document.querySelectorAll('[aria-pressed="true"]')].map((el) => el.getAttribute('aria-label')?.slice(0, -5))
  it('shows the ends and the band between them, and says so', () => {
    render(<RangeCalendar locale="en-GB" defaultValue={['2026-03-10', '2026-03-12']} />)
    expect(document.querySelectorAll('[aria-pressed="true"]')).toHaveLength(3)
    expect(button(/10 March 2026, first day$/)).toBeTruthy()
    expect(button(/12 March 2026, last day$/)).toBeTruthy()
    expect(getComputedStyle(button(/11 March/).parentElement as Element).backgroundColor).not.toBe(
      getComputedStyle(button(/14 March/).parentElement as Element).backgroundColor,
    )
  })

  it('two presses in any order pick both ends; another month is a press away', () => {
    const onChange = vi.fn()
    const say = vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {})
    render(<RangeCalendar locale="en-GB" onChange={onChange} />)
    fireEvent.click(button(/ 20 March/))
    expect([chosen().length, onChange.mock.calls]).toEqual([1, []])
    expect(say.mock.calls).toEqual([['Now choose the other day']])
    fireEvent.click(button(/ 18 March/))
    expect(onChange.mock.calls).toEqual([[['2026-03-18', '2026-03-20']]])
    fireEvent.click(button(/ 30 March/))
    fireEvent.click(button('Next month'))
    fireEvent.click(button(/ 2 April/))
    expect(onChange.mock.lastCall).toEqual([['2026-03-30', '2026-04-02']])
  })
})

describe('DateRangePicker', () => {
  it('takes typed days and says which end is wrong', () => {
    const onChange = vi.fn()
    render(<DateRangePicker label="Stay" locale="de" helper="Two nights" onChange={onChange} />)
    expect([input(0), input(1)].map((el) => el.getAttribute('aria-label'))).toEqual([
      'Stay, First day',
      'Stay, Last day',
    ])
    enter('10.3.26', 0)
    enter('5.3.26', 1)
    expect([screen.queryByText('The last day is before the first'), onChange.mock.calls]).toEqual([
      expect.anything(),
      [[['2026-03-10', '']]],
    ])
    enter('1.3.26', 0)
    expect([input(0).value, input(1).value, onChange.mock.lastCall]).toEqual([
      '01.03.2026',
      '05.03.2026',
      [['2026-03-01', '2026-03-05']],
    ])
    expect(screen.getByText('Two nights')).toBeTruthy()
  })

  it('the calendar picks both and closes', () => {
    const onChange = vi.fn()
    render(
      <DateRangePicker
        locale="en-GB"
        defaultValue={['2026-03-10', '2026-03-12']}
        onChange={onChange}
        labels={{ open: '[Þîçķ]', from: '[Ƒŕöm]' }}
      />,
    )
    expect(input(0).getAttribute('aria-label')).toBe('[Ƒŕöm]')
    fireEvent.click(button('[Þîçķ]'))
    wait()
    expect(button(/10 March 2026, first day/)).toBeTruthy()
    fireEvent.click(button(/ 20 March/))
    fireEvent.click(button(/ 23 March/))
    wait(1000)
    expect([onChange.mock.calls, input(1).value, screen.queryByText('March 2026')]).toEqual([
      [[['2026-03-20', '2026-03-23']]],
      '23/03/2026',
      null,
    ])
  })

  it('keeps its ring while the focus goes from one half to the other', () => {
    const [from, to] = [createRef<TextInputInstance>(), createRef<TextInputInstance>()]
    render(<DateRangePicker testID="f" fromProps={{ ref: from }} toProps={{ ref: to, testID: 'to' }} />)
    expect([from.current, to.current]).toEqual([input(0), input(1)])
    expect(input(1).dataset.testid).toBe('to')
    const ring = () => getComputedStyle(input(0).parentElement as Element).borderTopWidth
    expect(ring()).toBe('1px')
    fireEvent.focus(input(0))
    expect(ring()).toBe('2px')
    // the other half may hear first
    fireEvent.focus(input(1))
    fireEvent.blur(input(0))
    expect(ring()).toBe('2px')
    fireEvent.blur(input(1))
    expect(ring()).toBe('1px')
  })
})
