// Combobox, NumberField, RangeSlider, Calendar, DatePicker.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Calendar } from './calendar'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { NumberField } from './numberfield'
import { RangeSlider } from './rangeslider'

const key = (k: string, o: object = {}) => fireEvent.keyDown(document.activeElement as Element, { key: k, ...o })
const button = (name: string) => screen.getByRole('button', { name })
const formData = () => [...new FormData(document.querySelector('form') as HTMLFormElement).entries()]

describe('Combobox', () => {
  const options = [
    { value: 'x', label: 'Other', group: 'More' },
    { value: 'b', label: 'Berlin' },
    { value: 'n', label: 'Bern', disabled: true },
    { value: 'p', label: 'São Paulo', sub: 'Brazil', icon: 'info' },
  ]
  const box = () => screen.getByRole('combobox') as HTMLInputElement
  const names = () => screen.queryAllByRole('option').map((o) => o.querySelector('.vsl-select__name')?.textContent)
  const active = () => document.getElementById(box().getAttribute('aria-activedescendant') ?? '-')?.textContent
  const type = (text: string) => fireEvent.change(box(), { target: { value: text } })
  const setup = (p: object = {}) => {
    const onChange = vi.fn()
    render(<Combobox label="City" options={options} onChange={onChange} {...p} />)
    act(() => box().focus())
    return onChange
  }

  it('opens on a press; typing filters in any case, without accents, in the label and the second line', () => {
    const onChange = setup()
    expect([box().getAttribute('aria-expanded'), names()]).toEqual(['false', []])
    fireEvent.click(box())
    expect(names()).toEqual(['Berlin', 'Bern', 'São Paulo', 'Other'])
    type('sao')
    expect([names(), active()]).toEqual([['São Paulo'], 'São PauloBrazil'])
    type('braz')
    expect(names()).toEqual(['São Paulo'])
    fireEvent.click(screen.getByRole('option'))
    expect([box().value, names(), onChange.mock.calls]).toEqual(['São Paulo', [], [['p']]])
  })

  it('↓ and ↑ open the list on the chosen option and move, past disabled ones; Enter picks', () => {
    const onChange = setup({ defaultValue: 'b' })
    key('ArrowDown')
    expect(active()).toBe('Berlin')
    key('ArrowDown')
    expect(active()).toContain('São Paulo')
    key('ArrowDown')
    key('ArrowDown')
    expect(active()).toBe('Other')
    key('Enter')
    expect([onChange.mock.calls, box().value]).toEqual([[['x']], 'Other'])
    key('Escape') // closed: left to whatever is around the field
    act(() => box().blur())
    expect(box().value).toBe('Other')
  })

  it('with nothing chosen ↓ opens on the first option, ↑ on the last', () => {
    setup()
    key('ArrowUp')
    expect(active()).toBe('Other')
    key('Escape')
    key('ArrowDown')
    expect([active(), screen.getByRole('listbox', { name: 'City' })]).toEqual(['Berlin', expect.anything()])
  })

  it('Esc and leaving the field put the chosen label back; a label typed in full picks it; an empty field clears', () => {
    const onChange = setup({ defaultValue: 'p' })
    type('zzz')
    expect(screen.getByRole('status').textContent).toBe('No matches')
    key('Escape')
    expect([box().value, names()]).toEqual(['São Paulo', []])
    type('zz')
    act(() => box().blur())
    expect([box().value, onChange.mock.calls]).toEqual(['São Paulo', []])
    act(() => box().focus())
    type('BERLIN')
    act(() => box().blur())
    expect([box().value, onChange.mock.lastCall]).toEqual(['Berlin', ['b']])
    act(() => box().focus())
    type('')
    key('Enter')
    expect([box().value, onChange.mock.lastCall]).toEqual(['', ['']])
  })

  it('✕ clears, the chevron opens and closes; neither takes focus', () => {
    const onChange = setup({ defaultValue: 'b', labels: { clear: '[Çļéåŕ]', open: '[Öþéñ]', empty: '[Ñö]' } })
    expect(fireEvent.mouseDown(button('[Çļéåŕ]'))).toBe(false)
    fireEvent.click(button('[Çļéåŕ]'))
    expect([onChange.mock.calls, screen.queryByRole('button', { name: '[Çļéåŕ]' })]).toEqual([[['']], null])
    fireEvent.click(button('[Öþéñ]'))
    expect(names()).toHaveLength(4)
    fireEvent.click(button('[Öþéñ]'))
    expect(names()).toHaveLength(0)
    type('berlin')
    fireEvent.click(button('[Öþéñ]'))
    key('Enter') // closed, with a text not read yet
    expect(onChange.mock.lastCall).toEqual(['b'])
    type('zz')
    expect(screen.getByRole('status').textContent).toBe('[Ñö]')
  })

  it('options from a server: no filter of its own, the text goes out, "Loading…" until they come', () => {
    const onQuery = vi.fn()
    const p = { options: [], filter: false as const, onQuery, loading: true }
    const { rerender } = render(<Combobox {...p} />)
    type('be')
    expect(screen.getByRole('status').textContent).toBe('Loading…')
    rerender(<Combobox {...p} options={options} loading={false} />)
    expect(names()).toHaveLength(4)
    fireEvent.click(screen.getByText('Berlin'))
    expect(onQuery.mock.calls).toEqual([['be'], ['']])
    // the next search, or none, leaves the chosen one out
    rerender(<Combobox {...p} loading={false} />)
    expect(box().value).toBe('Berlin')
    type('sa')
    rerender(<Combobox {...p} options={options.slice(3)} loading={false} />)
    expect(active()).toContain('São Paulo')
    fireEvent.keyDown(box(), { key: 'Escape' })
    expect(box().value).toBe('Berlin')
  })

  it('allowCustom: the text itself; it goes with a form', () => {
    render(
      <form>
        <Combobox name="tag" allowCustom options={options} />
      </form>,
    )
    type('Ber') // Berlin is on offer, but the text is a value too
    key('Enter')
    expect(box().value).toBe('Ber')
    type(' new one ')
    key('Enter')
    fireEvent.blur(box())
    expect([box().value, formData()]).toEqual(['new one', [['tag', 'new one']]])
  })

  it('disabled and read-only: nothing opens', () => {
    const { rerender } = render(<Combobox options={options} defaultValue="b" disabled />)
    fireEvent.click(button('Show options'))
    rerender(<Combobox options={options} defaultValue="b" inputProps={{ readOnly: true }} />)
    fireEvent.click(box())
    fireEvent.keyDown(box(), { key: 'ArrowDown' })
    expect([names(), screen.queryByRole('button', { name: 'Clear' })]).toEqual([[], null])
  })
})

describe('NumberField', () => {
  const field = () => screen.getByRole('spinbutton') as HTMLInputElement
  const type = (text: string) => fireEvent.change(field(), { target: { value: text } })

  it.each([
    ['de', '12.345,67', 12345.67],
    ['ru', '12.345,67', 12345.67],
    ['en', '12,345.67', 12345.67],
  ])('a number typed key by key into an empty field is read as %s writes it: %s', (locale, text, n) => {
    const onChange = vi.fn()
    render(<NumberField locale={locale} onChange={onChange} />)
    for (let i = 1; i <= text.length; i++) type(text.slice(0, i))
    fireEvent.blur(field())
    expect(onChange.mock.calls).toEqual([[n]])
  })

  it('formats numbers for the locale and commits on Enter or blur', () => {
    const onChange = vi.fn()
    render(<NumberField label="Weight" suffix="kg" locale="de" defaultValue={1234.5} onChange={onChange} max={5000} />)
    expect([field().value, field().getAttribute('aria-valuetext')]).toEqual(['1.234,5', '1.234,5 kg'])
    type('2.000,25')
    expect([onChange.mock.calls, field().getAttribute('aria-valuenow')]).toEqual([[], '2000.25'])
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect([onChange.mock.calls, field().value]).toEqual([[[2000.25]], '2.000,25'])
    type('9999')
    fireEvent.blur(field())
    expect([onChange.mock.lastCall, field().value]).toEqual([[5000], '5.000'])
    type('abc')
    fireEvent.blur(field())
    type('7')
    fireEvent.keyDown(field(), { key: 'Escape' })
    expect([onChange.mock.calls.length, field().value]).toEqual([2, '5.000'])
    type('')
    fireEvent.blur(field())
    expect(onChange.mock.lastCall).toEqual([null])
  })

  it('↑ ↓ and Page keys step, from what is typed too', () => {
    const onChange = vi.fn()
    render(<NumberField locale="en" defaultValue={0.1} step={0.1} min={0} max={50} onChange={onChange} />)
    fireEvent.keyDown(field(), { key: 'ArrowUp' })
    fireEvent.keyDown(field(), { key: 'PageUp' })
    type('10')
    fireEvent.keyDown(field(), { key: 'ArrowDown' })
    fireEvent.keyDown(field(), { key: 'a' })
    expect(onChange.mock.calls).toEqual([[0.2], [1.2], [9.9]])
  })

  it('a held button goes on stepping and stops at the limit; a press by a screen reader steps once', () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(<NumberField defaultValue={0} min={0} max={5} onChange={onChange} labels={{ increase: '[Úþ]' }} />)
      expect((button('Decrease') as HTMLButtonElement).disabled).toBe(true)
      fireEvent.pointerDown(button('[Úþ]'), { button: 0 })
      act(() => vi.advanceTimersByTime(400))
      expect(onChange.mock.lastCall).toEqual([2])
      fireEvent.pointerUp(button('[Úþ]'))
      act(() => vi.advanceTimersByTime(1000))
      expect(onChange.mock.lastCall).toEqual([2])
      fireEvent.click(button('[Úþ]'))
      expect(onChange.mock.lastCall).toEqual([3])
      fireEvent.pointerDown(button('[Úþ]'), { button: 0 })
      act(() => vi.advanceTimersByTime(5000))
      expect([onChange.mock.lastCall, vi.getTimerCount()]).toEqual([[5], 0])
    } finally {
      vi.useRealTimers()
    }
  })

  it('submits the number as a machine reads it; read-only does not step', () => {
    render(
      <form>
        <NumberField name="n" locale="de" defaultValue={1234.5} hideButtons />
        <NumberField name="ro" defaultValue={1} inputProps={{ readOnly: true }} />
      </form>,
    )
    fireEvent.keyDown(screen.getAllByRole('spinbutton')[1] as Element, { key: 'ArrowUp' })
    expect(formData()).toEqual([
      ['n', '1234.5'],
      ['ro', '1'],
    ])
    expect(screen.getAllByRole('button')).toHaveLength(2)
  })
})

describe('RangeSlider', () => {
  const ends = () => screen.getAllByRole('slider') as [HTMLElement, HTMLElement]
  const track = () => document.querySelector('.vsl-range__track') as HTMLElement
  const at = (x: number) => ({ clientX: x, button: 0, pointerId: 1 })
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 48))
  })
  afterEach(() => void vi.restoreAllMocks())

  it('two sliders in a named group; each says how far it can go', () => {
    render(<RangeSlider label="Price" value={[20, 60]} minGap={10} format={(v) => `€${v}`} labels={{ max: '[Màx]' }} />)
    expect(screen.getByRole('group', { name: 'Price' }).textContent).toContain('€20 – €60')
    const [a, b] = ends()
    expect(['min', 'max', 'now', 'text'].map((k) => a.getAttribute(`aria-value${k}`))).toEqual(['0', '50', '20', '€20'])
    expect([b.getAttribute('aria-label'), b.getAttribute('aria-valuemin')]).toEqual(['[Màx]', '30'])
  })

  it('the keys move the end they are on, up to the other one', () => {
    const onChange = vi.fn()
    render(<RangeSlider defaultValue={[20, 60]} step={5} onChange={onChange} />)
    const [a, b] = ends()
    for (const k of ['ArrowRight', 'ArrowDown', 'PageUp', 'End', 'x']) fireEvent.keyDown(a, { key: k })
    fireEvent.keyDown(b, { key: 'End' })
    expect(onChange.mock.calls.map((c) => c[0])).toEqual([
      [25, 60],
      [20, 60],
      [30, 60],
      [60, 60],
      [60, 100],
    ])
  })

  it('a press takes the nearer end, a drag moves it; from one spot the way decides', () => {
    const onChange = vi.fn()
    render(<RangeSlider defaultValue={[20, 60]} onChange={onChange} readout={false} />)
    fireEvent.pointerDown(track(), at(50))
    expect([onChange.mock.lastCall, document.activeElement]).toEqual([[[20, 50]], ends()[1]])
    expect(ends()[1].textContent).toBe('50')
    fireEvent.pointerMove(track(), at(5))
    expect(onChange.mock.lastCall).toEqual([[20, 20]])
    fireEvent.pointerUp(track(), at(5))
    fireEvent.pointerMove(track(), at(90))
    fireEvent.pointerDown(track(), at(20))
    expect(onChange).toHaveBeenCalledTimes(2)
    fireEvent.pointerMove(track(), at(10))
    expect([onChange.mock.lastCall, document.activeElement]).toEqual([[[10, 20]], ends()[0]])
  })

  it('disabled: no keys, no presses; both ends go with a form', () => {
    const onChange = vi.fn()
    const { rerender } = render(<RangeSlider defaultValue={[1, 2]} disabled onChange={onChange} />)
    fireEvent.keyDown(ends()[0], { key: 'End' })
    fireEvent.pointerDown(track(), at(50))
    expect([onChange.mock.calls, ends()[0].tabIndex]).toEqual([[], -1])
    rerender(
      <form>
        <RangeSlider name="r" defaultValue={[1, 2]} />
      </form>,
    )
    expect(formData()).toEqual([
      ['r', '1'],
      ['r', '2'],
    ])
  })
})

describe('Calendar', () => {
  const title = () => document.querySelector('.vsl-calendar__title')?.textContent
  const on = () => document.activeElement?.getAttribute('aria-label')
  const day = (name: RegExp) => screen.getByRole('button', { name })

  it('shows the month of the value, in the language and week of the locale', () => {
    render(<Calendar locale="de" value="2026-03-01" />)
    expect([title(), screen.getAllByRole('columnheader')[0]?.textContent]).toEqual(['März 2026', 'Mo'])
    expect(screen.getAllByRole('row')).toHaveLength(7)
    const cell = day(/ 1\. März 2026/)
    expect([cell.parentElement?.getAttribute('aria-selected'), cell.tabIndex]).toEqual(['true', 0])
  })

  it('the keys move by day, week, month and year; focus follows into another month', () => {
    const onChange = vi.fn()
    render(<Calendar locale="en-GB" defaultValue="2026-03-31" onChange={onChange} />)
    act(() => day(/31 March/).focus())
    const seen = ['ArrowRight', 'ArrowUp', 'Home', 'End', 'PageUp', 'ArrowLeft', 'ArrowDown'].map((k) => {
      key(k)
      return on()?.replace(/^\w+,? /, '')
    })
    expect(seen).toEqual([
      '1 April 2026',
      '25 March 2026',
      '23 March 2026',
      '29 March 2026',
      '28 February 2026',
      '27 February 2026',
      '6 March 2026',
    ])
    key('PageDown', { shiftKey: true })
    expect(title()).toBe('March 2027')
    key('q')
    fireEvent.click(document.activeElement as Element)
    expect(onChange.mock.calls).toEqual([['2027-03-06']])
  })

  it('days out of range or taken can be reached, not picked; the arrows stop at the limits', () => {
    const onChange = vi.fn()
    render(
      <Calendar
        locale="en-GB"
        defaultValue="2026-03-10"
        min="2026-03-05"
        max="2026-04-20"
        isDayDisabled={(d) => d === '2026-03-11'}
        onChange={onChange}
        labels={{ previous: '[Þŕév]', next: '[Ñéxţ]' }}
      />,
    )
    expect(button('[Þŕév]').getAttribute('aria-disabled')).toBe('true')
    fireEvent.click(day(/11 March/))
    fireEvent.click(day(/ 4 March/))
    expect(onChange).not.toHaveBeenCalled()
    act(() => day(/10 March/).focus())
    key('PageUp')
    expect(on()).toContain('5 March')
    key('ArrowUp')
    expect(on()).toContain('5 March')
    fireEvent.click(button('[Ñéxţ]'))
    expect([title(), button('[Ñéxţ]').getAttribute('aria-disabled')]).toEqual(['April 2026', 'true'])
  })

  it('a value from outside brings its month into view', () => {
    const { rerender } = render(<Calendar locale="en-GB" value="2026-03-10" />)
    rerender(<Calendar locale="en-GB" value="2027-01-02" />)
    expect(title()).toBe('January 2027')
    rerender(<Calendar locale="en-GB" value="" />)
    expect(title()).toBe('January 2027')
  })
})

describe('DatePicker', () => {
  const field = () => screen.getByRole('textbox') as HTMLInputElement
  const type = (text: string) => fireEvent.change(field(), { target: { value: text } })

  it('takes a typed date, says what is wrong with others and is empty until it is put right', () => {
    const onChange = vi.fn()
    render(
      <form>
        <DatePicker
          label="Day"
          name="day"
          locale="de"
          defaultValue="2026-03-01"
          min="2026-01-01"
          onChange={onChange}
          labels={{ format: '[Ñö]', range: '[Çļöšéð]' }}
        />
      </form>,
    )
    expect([field().value, field().placeholder]).toEqual(['01.03.2026', 'dd.mm.yyyy'])
    type('5.4.26')
    fireEvent.keyDown(field(), { key: 'Enter' })
    expect([field().value, formData()]).toEqual(['05.04.2026', [['day', '2026-04-05']]])
    type('31.2.26')
    fireEvent.blur(field())
    expect([field().value, screen.getByRole('alert').textContent, formData()]).toEqual(['31.2.26', '[Ñö]', []])
    expect(field().getAttribute('aria-invalid')).toBe('true')
    type('1.1.2020')
    expect(screen.queryByRole('alert')).toBeNull()
    fireEvent.blur(field())
    expect(screen.getByRole('alert').textContent).toBe('[Çļöšéð]')
    type('')
    fireEvent.blur(field())
    expect([screen.queryByRole('alert'), onChange.mock.calls.flat()]).toEqual([null, ['2026-04-05', '']])
  })

  it('the button and ↓ open the calendar on the value; a pick closes it and returns focus', () => {
    const onChange = vi.fn()
    render(<DatePicker locale="en-GB" defaultValue="2026-03-01" onChange={onChange} labels={{ open: '[Þîçķ]' }} />)
    fireEvent.keyDown(field(), { key: 'ArrowDown' })
    const card = screen.getByRole('dialog', { name: '[Þîçķ]' })
    expect(document.activeElement?.getAttribute('aria-label')).toContain('1 March 2026')
    fireEvent.click(within(card).getByRole('button', { name: /12 March/ }))
    expect([onChange.mock.calls, field().value, screen.queryByRole('dialog')]).toEqual([
      [['2026-03-12']],
      '12/03/2026',
      null,
    ])
    expect(document.activeElement).toBe(button('[Þîçķ]'))
  })

  it('a value set from outside replaces a text that was no date', () => {
    function Page() {
      const [day, setDay] = useState('')
      return (
        <>
          <DatePicker locale="de" value={day} onChange={setDay} />
          <button type="button" onClick={() => setDay('2026-03-01')}>
            Set
          </button>
        </>
      )
    }
    render(<Page />)
    type('soon')
    fireEvent.blur(field())
    fireEvent.click(button('Set'))
    expect([field().value, screen.queryByRole('alert')]).toEqual(['01.03.2026', null])
  })

  it('disabled: no calendar', () => {
    render(<DatePicker disabled defaultValue="2026-03-01" />)
    fireEvent.keyDown(field(), { key: 'ArrowDown' })
    expect([screen.queryByRole('dialog'), (button('Choose a date') as HTMLButtonElement).disabled]).toEqual([
      null,
      true,
    ])
  })
})
