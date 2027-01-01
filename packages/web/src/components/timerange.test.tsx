// TimePicker, RangeCalendar, DateRangePicker.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createRef, useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DayRange } from '@unspoken/vessel-ui-core'
import { Dialog } from './dialog'
import { DateRangePicker } from './daterangepicker'
import { RangeCalendar } from './rangecalendar'
import { TimePicker } from './timepicker'

const key = (k: string, o: object = {}) => fireEvent.keyDown(document.activeElement as Element, { key: k, ...o })
const button = (name: string | RegExp) => screen.getByRole('button', { name })
const formData = () => [...new FormData(document.querySelector('form') as HTMLFormElement).entries()]
const focused = () => document.activeElement?.textContent

afterEach(() => void vi.useRealTimers())

describe('TimePicker', () => {
  const field = () => screen.getByRole('textbox') as HTMLInputElement
  const type = (text: string) => fireEvent.change(field(), { target: { value: text } })

  it('takes a typed time, says what is wrong with others and is empty until it is put right', () => {
    const onChange = vi.fn()
    render(
      <form>
        <TimePicker
          label="At"
          name="at"
          locale="en-US"
          defaultValue="09:00"
          max="20:00"
          onChange={onChange}
          labels={{ format: '[Ñö]', range: '[Çļöšéð]' }}
        />
      </form>,
    )
    expect([field().value, field().placeholder, field().inputMode]).toEqual(['9:00 AM', 'hh:mm AM', 'text'])
    type('230p')
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect([field().value, formData()]).toEqual(['2:30 PM', [['at', '14:30']]])
    type('late')
    fireEvent.blur(field())
    expect([field().value, screen.getByRole('alert').textContent, formData()]).toEqual(['late', '[Ñö]', []])
    expect(field().getAttribute('aria-invalid')).toBe('true')
    type('9 pm')
    fireEvent.blur(field())
    expect(screen.getByRole('alert').textContent).toBe('[Çļöšéð]')
    type('')
    fireEvent.blur(field())
    expect([screen.queryByRole('alert'), onChange.mock.calls.flat()]).toEqual([null, ['14:30', '']])
  })

  it('↓ opens the list at the chosen time; the keys and digits move, Enter picks and returns focus', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    const onChange = vi.fn()
    render(
      <TimePicker
        locale="de"
        min="08:00"
        max="18:00"
        defaultValue="09:00:00"
        onChange={onChange}
        step={60}
        placeholder="?"
      />,
    )
    expect([field().value, field().inputMode, field().placeholder]).toEqual(['09:00', 'numeric', '?'])
    fireEvent.keyDown(field(), { key: 'ArrowDown' })
    const list = within(screen.getByRole('dialog', { name: 'Choose a time' })).getByRole('listbox')
    expect(within(list).getAllByRole('option')).toHaveLength(11)
    expect([focused(), document.activeElement?.getAttribute('aria-selected')]).toEqual(['09:00', 'true'])
    key('ArrowDown')
    expect(focused()).toBe('10:00')
    key('End')
    expect(focused()).toBe('18:00')
    key('1')
    key('4')
    expect(focused()).toBe('14:00')
    vi.setSystemTime(Date.now() + 1000)
    key('9')
    expect(focused()).toBe('09:00')
    vi.setSystemTime(Date.now() + 1000)
    key('1')
    expect(focused()).toBe('10:00')
    key('1')
    expect(focused()).toBe('11:00')
    vi.setSystemTime(Date.now() + 1000)
    key('1')
    key('4')
    key('Enter')
    expect([field().value, onChange.mock.calls, screen.queryByRole('dialog')]).toEqual(['14:00', [['14:00']], null])
    expect(document.activeElement).toBe(button('Choose a time'))
  })

  it('without a value it opens at the present time, and passes over the ones that are taken', () => {
    vi.useFakeTimers({ now: new Date(2026, 2, 1, 9, 40), toFake: ['Date'] })
    const onChange = vi.fn()
    const taken = (time: string) => time === '10:00'
    render(<TimePicker locale="en-US" hour12={false} isTimeDisabled={taken} onChange={onChange} defaultOpen />)
    expect(focused()).toBe('10:30')
    const off = screen.getByRole('option', { name: '10:00' })
    expect(off.getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(off)
    expect(onChange).not.toHaveBeenCalled()
    key('ArrowUp')
    expect(focused()).toBe('09:30')
  })

  it('the list stands with that time in the middle', () => {
    const size = (name: 'offsetTop' | 'offsetHeight' | 'clientHeight', get: (el: HTMLElement) => number) =>
      vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
        return get(this)
      })
    const spies = [
      size('offsetTop', (el) => [...(el.parentElement?.children ?? [])].indexOf(el) * 40),
      size('offsetHeight', () => 40),
      size('clientHeight', () => 300),
    ]
    render(<TimePicker locale="de" defaultValue="12:00" defaultOpen />)
    expect(screen.getByRole('dialog').scrollTop).toBe(24 * 40 - 130)
    for (const s of spies) s.mockRestore()
  })
})

describe('RangeCalendar', () => {
  const day = (name: RegExp) => screen.getByRole('button', { name })
  const cells = (what: string) =>
    [...document.querySelectorAll(what)].map((el) => (el.querySelector('button') ?? el).textContent)
  const setup = (p: object = {}) => {
    const onChange = vi.fn()
    render(<RangeCalendar locale="en-GB" defaultValue={['2026-03-10', '2026-03-13']} onChange={onChange} {...p} />)
    return onChange
  }

  it('shows the ends and the band between them, and says so', () => {
    setup()
    expect(cells('[data-selected]')).toEqual(['10', '13'])
    expect([cells('td[data-within]'), cells('td[aria-selected="true"]')]).toEqual([
      ['10', '11', '12', '13'],
      ['10', '11', '12', '13'],
    ])
    expect([cells('td[data-from]'), cells('td[data-to]')]).toEqual([['10'], ['13']])
    expect([day(/10 March 2026, first day$/), day(/13 March 2026, last day$/), day(/11 March 2026$/)]).toHaveLength(3)
  })

  it('two presses in any order; the pointer shows the range on its way', () => {
    const onChange = setup()
    fireEvent.click(day(/20 March/))
    expect([cells('td[data-within]'), cells('[data-selected]'), onChange.mock.calls]).toEqual([[], ['20'], []])
    expect(screen.getByRole('status').textContent).toBe('Now choose the other day')
    fireEvent.pointerEnter(day(/18 March/))
    expect(cells('td[data-within]')).toEqual(['18', '19', '20'])
    fireEvent.pointerLeave(screen.getByRole('grid'))
    expect(cells('td[data-within]')).toEqual([])
    fireEvent.click(day(/18 March/))
    expect([onChange.mock.calls, screen.getByRole('status').textContent]).toEqual([
      [[['2026-03-18', '2026-03-20']]],
      '',
    ])
  })

  it('by the keys, into another month; Esc forgets the first end, and only then is let go', () => {
    const onKeyDown = vi.fn()
    const onChange = setup({ onKeyDown })
    act(() => day(/10 March/).focus())
    fireEvent.click(document.activeElement as Element)
    key('ArrowRight')
    expect(cells('td[data-within]')).toEqual(['10', '11'])
    // `fireEvent` says whether nobody prevented it
    expect(key('Escape')).toBe(false)
    expect(cells('td[data-within]')).toEqual(['10', '11', '12', '13'])
    expect(key('Escape')).toBe(true)
    fireEvent.click(document.activeElement as Element)
    key('PageDown')
    fireEvent.click(document.activeElement as Element)
    expect(onChange.mock.calls).toEqual([[['2026-03-11', '2026-04-11']]])
    expect([document.querySelector('.vsl-calendar__title')?.textContent, onKeyDown.mock.calls.length]).toEqual([
      'April 2026',
      4,
    ])
  })

  it('a day that can’t be picked ends it, unless a range may pass over it', () => {
    const isDayDisabled = (d: string) => d === '2026-03-18'
    const onChange = setup({ isDayDisabled })
    fireEvent.click(day(/17 March/))
    fireEvent.click(day(/18 March/))
    fireEvent.click(day(/19 March/))
    expect([cells('[data-selected]'), onChange.mock.calls]).toEqual([['19'], []])
  })
})

describe('DateRangePicker', () => {
  const half = (i: 0 | 1) => screen.getAllByRole('textbox')[i] as HTMLInputElement
  const enter = (i: 0 | 1, text: string) => {
    fireEvent.change(half(i), { target: { value: text } })
    fireEvent.blur(half(i))
  }

  it('is a group with two fields, both named and described', () => {
    const [from, to] = [createRef<HTMLInputElement>(), createRef<HTMLInputElement>()]
    render(
      <DateRangePicker
        label="Stay"
        locale="de"
        helper="Two nights at least"
        icon="search"
        size="small"
        required
        fromProps={{ ref: from, id: 'in' }}
        toProps={{ ref: to, readOnly: true }}
      />,
    )
    expect(screen.getByRole('group').getAttribute('aria-labelledby')).toBe('in-label')
    expect(document.getElementById('in-label')?.textContent).toBe('Stay *')
    expect([from.current, to.current]).toEqual([half(0), half(1)])
    expect([0, 1].map((i) => half(i as 0).getAttribute('aria-label'))).toEqual(['First day', 'Last day'])
    for (const i of [0, 1] as const) {
      expect(document.getElementById(half(i).getAttribute('aria-describedby') ?? '-')?.textContent).toBe(
        'Two nights at least',
      )
      expect([half(i).required, half(i).placeholder]).toEqual([true, 'dd.mm.yyyy'])
    }
    expect([half(0).readOnly, half(1).readOnly]).toEqual([false, true])
    fireEvent.keyDown(half(1), { key: 'ArrowDown' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('takes typed days, says which end is wrong, and submits both', () => {
    const onChange = vi.fn()
    render(
      <form>
        <DateRangePicker aria-label="Stay" name="stay" locale="de" onChange={onChange} />
      </form>,
    )
    expect(formData()).toEqual([])
    enter(0, '10.3.26')
    expect(formData()).toEqual([
      ['stay', '2026-03-10'],
      ['stay', ''],
    ])
    enter(1, '5.3.26')
    expect(screen.getByRole('alert').textContent).toBe('The last day is before the first')
    expect([0, 1].map((i) => half(i as 0).getAttribute('aria-invalid'))).toEqual([null, 'true'])
    fireEvent.change(half(0), { target: { value: '1.3.26' } })
    fireEvent.keyDown(half(0), { key: 'Enter' })
    expect([screen.queryByRole('alert'), half(0).value, half(1).value]).toEqual([null, '01.03.2026', '05.03.2026'])
    expect(onChange.mock.lastCall).toEqual([['2026-03-01', '2026-03-05']])
    enter(0, 'soon')
    expect(screen.getByRole('alert').textContent).toBe('Not a date')
    fireEvent.reset(document.querySelector('form') as HTMLFormElement)
  })

  it('the calendar picks both, closes and returns focus; with one end typed it asks for the other', () => {
    function Page() {
      const [stay, setStay] = useState<DayRange>(['', ''])
      return (
        <>
          <DateRangePicker locale="en-GB" value={stay} onChange={setStay} min="2026-03-02" />
          <p data-testid="stay">{stay.join(' ')}</p>
        </>
      )
    }
    render(<Page />)
    fireEvent.change(half(0), { target: { value: '10/3/26' } })
    fireEvent.keyDown(half(0), { key: 'ArrowDown' })
    const card = () => within(screen.getByRole('dialog', { name: 'Choose dates' }))
    expect(document.activeElement?.getAttribute('aria-label')).toContain('10 March 2026')
    fireEvent.click(card().getByRole('button', { name: /12 March/ }))
    expect([screen.queryByRole('dialog'), document.activeElement]).toEqual([null, button('Choose dates')])
    expect([half(0).value, half(1).value]).toEqual(['10/03/2026', '12/03/2026'])
    fireEvent.click(button('Choose dates'))
    fireEvent.click(card().getByRole('button', { name: /20 March/ }))
    expect(screen.getByTestId('stay').textContent).toBe('2026-03-10 2026-03-12')
    // Esc gives up the new range first, then the calendar
    key('Escape')
    expect(screen.queryByRole('dialog')).not.toBeNull()
    key('Escape')
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('an error of the app is that of both ends; locked, it opens nothing', () => {
    const { rerender } = render(<DateRangePicker error="Choose dates" locale="de" autoFocus />)
    expect(document.activeElement).toBe(half(0))
    expect([0, 1].map((i) => half(i as 0).getAttribute('aria-invalid'))).toEqual(['true', 'true'])
    rerender(<DateRangePicker readOnly defaultOpen />)
    expect([half(0).readOnly, screen.queryByRole('dialog')]).toEqual([true, null])
    fireEvent.keyDown(half(0), { key: 'ArrowDown' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('the caller’s handlers run besides its own', () => {
    const heard = vi.fn()
    const on = (name: string) => () => heard(name)
    render(
      <Dialog open title="d">
        <DateRangePicker
          format="d MMMM yyyy"
          locale="en-GB"
          fromProps={{ onChange: on('change'), onBlur: on('blur'), onKeyDown: (e) => e.preventDefault() }}
        />
      </Dialog>,
    )
    expect(half(0).inputMode).toBe('text')
    fireEvent.keyDown(half(0), { key: 'ArrowDown' })
    enter(0, '1 mar 26')
    expect([heard.mock.calls.flat(), half(0).value, screen.getAllByRole('dialog').length]).toEqual([
      ['change', 'blur'],
      '1 March 2026',
      1,
    ])
  })
})
