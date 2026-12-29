// Combobox, NumberField, RangeSlider, Calendar, DatePicker.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Calendar } from './calendar'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { NumberField } from './numberfield'
import { RangeSlider } from './rangeslider'

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const input = () => document.querySelector('input') as HTMLInputElement
const type = (text: string) => fireEvent.change(input(), { target: { value: text } })
const enter = () => fireEvent.keyDown(input(), { key: 'Enter' })

describe('Combobox', () => {
  const options = [
    { value: 'b', label: 'Berlin' },
    { value: 'n', label: 'Bern', disabled: true },
    { value: 'p', label: 'São Paulo', icon: 'info' },
  ]
  const names = () => screen.queryAllByRole('option').map((o) => o.textContent)
  const setup = (p: object = {}) => {
    const onChange = vi.fn()
    render(<Combobox label="City" options={options} onChange={onChange} {...p} />)
    return onChange
  }

  it('opens with focus, filters, and picks', () => {
    const onChange = setup()
    fireEvent.focus(input())
    expect(names()).toEqual(['Berlin', 'Bern', 'São Paulo'])
    type('sao')
    expect(names()).toEqual(['São Paulo'])
    // a press on the list leaves focus in the field
    expect(fireEvent.mouseDown(screen.getByRole('option'))).toBe(false)
    fireEvent.click(screen.getByRole('option'))
    expect([input().value, names(), onChange.mock.calls]).toEqual(['São Paulo', [], [['p']]])
    fireEvent.click(input())
    expect(names()).toHaveLength(3)
  })

  it('leaving puts the label back, a label typed in full picks it, an empty field clears', () => {
    const onChange = setup({ defaultValue: 'p', labels: { empty: '[Ñö]' } })
    type('zz')
    expect(screen.getByText('[Ñö]')).toBeTruthy()
    fireEvent.blur(input())
    expect([input().value, onChange.mock.calls]).toEqual(['São Paulo', []])
    type('berlin')
    fireEvent.blur(input())
    expect(onChange.mock.lastCall).toEqual(['b'])
    type('')
    fireEvent.blur(input())
    expect(onChange.mock.lastCall).toEqual([''])
  })

  it('Enter takes the only one left; ✕ clears; the chevron opens and closes', () => {
    const onChange = setup({ labels: { clear: '[Çļéåŕ]', open: '[Öþéñ]' } })
    type('paul')
    enter()
    expect(onChange.mock.lastCall).toEqual(['p'])
    fireEvent.click(button('[Çļéåŕ]'))
    expect([onChange.mock.lastCall, input().value]).toEqual([[''], ''])
    fireEvent.blur(input())
    fireEvent.click(button('[Öþéñ]'))
    expect(names()).toHaveLength(3)
    fireEvent.click(button('[Öþéñ]'))
    expect(names()).toHaveLength(0)
    expect(fireEvent.mouseDown(button('[Öþéñ]'))).toBe(false)
  })

  it('options from a server, and a text of its own', () => {
    const onQuery = vi.fn()
    const onChange = setup({ options: [], filter: false, onQuery, loading: true, allowCustom: true })
    type('new')
    expect(screen.getByText('Loading…')).toBeTruthy()
    fireEvent.blur(input())
    expect([onQuery.mock.calls.flat(), onChange.mock.calls, input().value]).toEqual([['new', ''], [['new']], 'new'])
  })

  it('remembers the chosen option when a search leaves it out', () => {
    const { rerender } = render(<Combobox options={options} filter={false} defaultValue="b" />)
    rerender(<Combobox options={[]} filter={false} defaultValue="b" />)
    expect(input().value).toBe('Berlin')
  })
})

describe('NumberField', () => {
  it('writes and reads numbers the locale’s way, when it loses focus', () => {
    const onChange = vi.fn()
    render(<NumberField label="Weight" suffix="kg" locale="de" defaultValue={1234.5} onChange={onChange} max={5000} />)
    expect(input().value).toBe('1.234,5')
    fireEvent.focus(input())
    type('9999')
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.blur(input())
    expect([onChange.mock.calls, input().value]).toEqual([[[5000]], '5.000'])
    type('')
    fireEvent.blur(input())
    expect(onChange.mock.lastCall).toEqual([null])
  })

  it('the buttons step, held down they go on until the limit', () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(<NumberField defaultValue={0} min={0} max={9} onChange={onChange} labels={{ increase: '[Úþ]' }} />)
      expect(button('Decrease').getAttribute('aria-disabled')).toBe('true')
      fireEvent.click(button('[Úþ]'))
      expect(onChange.mock.lastCall).toEqual([1])
      fireEvent.mouseDown(button('[Úþ]'))
      act(() => vi.advanceTimersByTime(600))
      expect(onChange.mock.lastCall?.[0]).toBeGreaterThan(1)
      for (let i = 0; i < 20; i++) act(() => vi.advanceTimersByTime(60))
      expect(onChange.mock.lastCall).toEqual([9])
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('RangeSlider', () => {
  const ends = () => screen.getAllByRole('slider') as [HTMLElement, HTMLElement]
  const track = () => ends()[0].parentElement as HTMLElement

  it('two adjustables, named after the slider, each with its own limits', () => {
    render(<RangeSlider label="Price" value={[20, 60]} minGap={10} format={(v) => `€${v}`} labels={{ min: '[Mîñ]' }} />)
    const [a, b] = ends()
    expect([a.getAttribute('aria-label'), b.getAttribute('aria-label')]).toEqual(['Price, [Mîñ]', 'Price, Maximum'])
    expect([a.getAttribute('aria-valuemax'), b.getAttribute('aria-valuemin')]).toEqual(['50', '30'])
    expect(screen.getByText('€20 – €60')).toBeTruthy()
  })

  it('a drag ends on the values that are shown, whatever the limit is by then', () => {
    const onChangeEnd = vi.fn()
    const at = (max: number) => <RangeSlider max={max} defaultValue={[20, 60]} onChangeEnd={onChangeEnd} />
    const { rerender } = render(at(100))
    layout(track(), 100, 48)
    const touch = (x: number) => ({ identifier: 0, target: track(), clientX: x, clientY: 9, pageX: x, pageY: 9 })
    const finger = track().firstElementChild as HTMLElement
    fireEvent.touchStart(finger, { touches: [touch(60)], changedTouches: [touch(60)] })
    fireEvent.touchMove(finger, { touches: [touch(90)], changedTouches: [touch(90)] })
    rerender(at(50))
    fireEvent.touchEnd(finger, { touches: [], changedTouches: [touch(90)] })
    expect(onChangeEnd.mock.calls).toEqual([[[20, 50]]])
  })

  it('a press takes the nearer end, a drag moves it; from one spot the way decides', () => {
    const onChange = vi.fn()
    const onChangeEnd = vi.fn()
    render(<RangeSlider defaultValue={[20, 60]} onChange={onChange} onChangeEnd={onChangeEnd} />)
    layout(track(), 100, 48)
    const go = (fn: typeof fireEvent.touchStart, x: number) => {
      const touches = [{ identifier: 0, target: track(), clientX: x, clientY: 9, pageX: x, pageY: 9 }]
      fn(track().firstElementChild as HTMLElement, {
        touches: fn === fireEvent.touchEnd ? [] : touches,
        changedTouches: touches,
      })
    }
    go(fireEvent.touchStart, 50)
    expect(onChange).not.toHaveBeenCalled() // it may as well be about to scroll the page
    go(fireEvent.touchEnd, 50)
    expect(onChange.mock.lastCall).toEqual([[20, 50]])
    expect(onChangeEnd.mock.calls).toEqual([[[20, 50]]])
    go(fireEvent.touchStart, 50)
    go(fireEvent.touchMove, 5)
    expect(onChange.mock.lastCall).toEqual([[20, 20]])
    go(fireEvent.touchEnd, 5)
    go(fireEvent.touchStart, 20)
    go(fireEvent.touchMove, 10)
    expect(onChange.mock.lastCall).toEqual([[10, 20]])
    go(fireEvent.touchEnd, 10)
    expect(onChange).toHaveBeenCalledTimes(3)
    expect(onChangeEnd).toHaveBeenCalledTimes(3)
  })

  it('a drag with a mouse selects no text', () => {
    render(<RangeSlider />)
    expect(track().style.userSelect).toBe('none')
  })
})

describe('Calendar and DatePicker', () => {
  it('a month in the language of the locale; days out of range or taken can’t be picked', () => {
    const onChange = vi.fn()
    render(
      <Calendar
        locale="de"
        defaultValue="2026-03-10"
        min="2026-03-05"
        isDayDisabled={(d) => d === '2026-03-11'}
        onChange={onChange}
        labels={{ previous: '[Þŕév]', next: '[Ñéxţ]' }}
      />,
    )
    expect(screen.getByText('März 2026')).toBeTruthy()
    expect(button('[Þŕév]').getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(button(/ 11\. März/))
    fireEvent.click(button(/ 4\. März/))
    expect(onChange).not.toHaveBeenCalled()
    fireEvent.click(button('[Ñéxţ]'))
    fireEvent.click(button(/ 2\. April/))
    expect([onChange.mock.calls, button(/ 2\. April/).getAttribute('aria-pressed')]).toEqual([[['2026-04-02']], 'true'])
  })

  describe('DatePicker', () => {
    beforeEach(() => {
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 80, 40))
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    })
    afterEach(() => {
      vi.useRealTimers()
      vi.restoreAllMocks()
    })

    it('takes a typed date and says what is wrong with others', () => {
      const onChange = vi.fn()
      render(<DatePicker locale="de" max="2027-01-01" onChange={onChange} labels={{ range: '[Çļöšéð]' }} />)
      expect(input().placeholder).toBe('dd.mm.yyyy')
      type('5.4.26')
      enter()
      expect([input().value, onChange.mock.lastCall]).toEqual(['05.04.2026', ['2026-04-05']])
      type('soon')
      fireEvent.blur(input())
      expect([screen.queryByText('Not a date'), onChange.mock.lastCall]).toEqual([expect.anything(), ['']])
      type('1.1.2030')
      fireEvent.blur(input())
      expect(screen.getByText('[Çļöšéð]')).toBeTruthy()
      type('')
      fireEvent.blur(input())
      expect([screen.queryByText('[Çļöšéð]'), onChange.mock.calls.length]).toEqual([null, 2])
    })

    it('a pick in the calendar closes it', () => {
      const onChange = vi.fn()
      render(<DatePicker locale="de" defaultValue="2026-03-01" onChange={onChange} labels={{ open: '[Þîçķ]' }} />)
      fireEvent.click(button('[Þîçķ]'))
      act(() => vi.advanceTimersByTime(50))
      fireEvent.click(button(/ 12\. März/))
      act(() => vi.advanceTimersByTime(1000))
      expect([onChange.mock.calls, input().value, screen.queryByText('März 2026')]).toEqual([
        [['2026-03-12']],
        '12.03.2026',
        null,
      ])
    })
  })
})
