// Controls whose props change while they are in use: options from a server, limits, a field switched to read-only.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { createToaster } from '@vessel-ui/core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Calendar } from './calendar'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { Dialog } from './dialog'
import { NumberField } from './numberfield'
import { TreeSelect } from './tree'
import { PageDots } from './pagedots'
import { PageStrip } from './pages'
import { RangeSlider } from './rangeslider'
import { Select } from './select'
import { Toast } from './toast'
import { ToastRegion } from './toastregion'

const opts = (...v: string[]) => v.map((x) => ({ value: x, label: x.toUpperCase() }))
const press = (key: string) => act(() => void fireEvent.keyDown(document.activeElement as Element, { key }))
const marked = () =>
  document.getElementById(document.activeElement?.getAttribute('aria-activedescendant') ?? '')?.textContent
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('options that change while the list is open', () => {
  const lists = {
    Select: (options: ReturnType<typeof opts>, onChange: () => void) => (
      <Select searchable options={options} onChange={onChange} aria-label="x" />
    ),
    Combobox: (options: ReturnType<typeof opts>, onChange: () => void) => (
      <Combobox options={options} onChange={onChange} aria-label="x" />
    ),
  }
  it.each(Object.entries(lists))('%s: the keys stay on their option, and Enter picks that one', (name, ui) => {
    const onChange = vi.fn()
    const { rerender } = render(ui(opts('a', 'b', 'c'), onChange))
    if (name === 'Select') fireEvent.click(screen.getByRole('button'))
    else {
      act(() => screen.getByRole('combobox').focus())
      press('ArrowDown')
    }
    press('ArrowDown')
    expect(marked()).toBe('B')
    rerender(ui(opts('new', 'a', 'b', 'c'), onChange))
    expect(marked()).toBe('B')
    // It is gone: Enter picks nothing in its place, and ↓ begins anew.
    rerender(ui(opts('new', 'a', 'c'), onChange))
    expect(marked()).toBeUndefined()
    rerender(ui(opts('new', 'a', 'b', 'c'), onChange))
    press('Enter')
    expect(onChange.mock.calls).toEqual([['b']])
  })

  it('Select: the focus on an option that is gone goes to another, so the keys still work', () => {
    const { rerender } = render(<Select options={opts('a', 'b')} defaultValue="b" aria-label="x" />)
    fireEvent.click(screen.getByRole('button'))
    expect(document.activeElement?.textContent).toBe('B')
    rerender(<Select options={opts('a')} defaultValue="b" aria-label="x" />)
    expect(document.activeElement?.textContent).toBe('A')
    rerender(<Select options={[]} defaultValue="b" aria-label="x" />)
    press('Escape')
    expect(screen.getByRole('button').getAttribute('aria-expanded')).toBe('false')
  })
})

it('Select: picking the chosen option again is no change', () => {
  const onChange = vi.fn()
  render(<Select options={opts('a', 'b')} defaultValue="b" onChange={onChange} aria-label="x" />)
  fireEvent.click(screen.getByRole('button'))
  fireEvent.click(screen.getByRole('option', { name: 'B' }))
  expect(screen.queryByRole('option')).toBeNull()
  expect(onChange).not.toHaveBeenCalled()
})

describe('NumberField', () => {
  it('buttons taken away under a hold stop stepping; the keys still step', () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { rerender } = render(<NumberField defaultValue={1} onChange={onChange} />)
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Increase' }), { button: 0 })
    act(() => void vi.advanceTimersByTime(600))
    const n = onChange.mock.calls.length
    expect(n).toBeGreaterThan(0)
    rerender(<NumberField defaultValue={1} onChange={onChange} hideButtons />)
    act(() => void vi.advanceTimersByTime(2000))
    expect(onChange.mock.calls.length).toBe(n)
    fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'ArrowUp' })
    expect(onChange.mock.calls.length).toBe(n + 1)
  })

  const hold = () => {
    vi.useFakeTimers()
    fireEvent.pointerDown(screen.getByRole('button', { name: 'Increase' }), { button: 0 })
  }
  it('switched to read-only, or off by its fieldset, under a held button stops stepping', async () => {
    const onChange = vi.fn()
    const { rerender } = render(<NumberField label="n" defaultValue={1} onChange={onChange} />)
    hold()
    rerender(<NumberField label="n" defaultValue={1} onChange={onChange} readOnly />)
    act(() => void vi.advanceTimersByTime(2000))
    expect(onChange.mock.calls).toEqual([[2]])
    vi.useRealTimers()

    const later = vi.fn()
    const form = (off: boolean) => (
      <fieldset key="f" disabled={off}>
        <NumberField label="n" defaultValue={1} onChange={later} />
      </fieldset>
    )
    rerender(form(false))
    hold()
    rerender(form(true))
    await act(async () => {}) // the fieldset is watched by an observer
    act(() => void vi.advanceTimersByTime(2000))
    expect(later.mock.calls).toEqual([[2]])
  })

  it('no number is an empty field, which steps from 0', () => {
    const onChange = vi.fn()
    render(<NumberField label="n" value={Number.NaN} onChange={onChange} />)
    const field = screen.getByRole<HTMLInputElement>('spinbutton')
    expect(field.value).toBe('')
    fireEvent.keyDown(field, { key: 'ArrowUp' })
    expect(onChange.mock.calls).toEqual([[0]])
  })
})

describe('RangeSlider', () => {
  const now = () => screen.getAllByRole('slider').map((s) => Number(s.getAttribute('aria-valuenow')))
  it('ends given the wrong way round stand in order', () => {
    render(<RangeSlider value={[80, 20]} aria-label="r" />)
    expect(now()).toEqual([20, 80])
  })
  it('limits that move under a drag hold for both ends', () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 100, 10))
    const onChange = vi.fn()
    const ui = (max: number) => <RangeSlider defaultValue={[20, 90]} max={max} onChange={onChange} aria-label="r" />
    const { container, rerender } = render(ui(100))
    const track = container.querySelector('.vsl-range__track') as Element
    fireEvent.pointerDown(track, { button: 0, pointerId: 1, clientX: 20 })
    rerender(ui(50))
    fireEvent.pointerMove(track, { pointerId: 1, clientX: 60 })
    expect(onChange.mock.calls).toEqual([[[30, 50]]])
  })
})

describe('a date with its time is no day', () => {
  const given = '2026-03-04T10:00:00Z'
  it('DatePicker shows it as it is, not as another date', () => {
    render(<DatePicker label="d" value={given} />)
    expect(screen.getByRole<HTMLInputElement>('textbox').value).toBe(given)
  })
  it('Calendar shows the month of today', () => {
    render(<Calendar value={given} locale="en" aria-label="c" />)
    expect(document.body.textContent).toContain(String(new Date().getFullYear()))
    expect(document.querySelector('[aria-selected="true"]')).toBeNull()
  })
})

describe('pages that are taken away', () => {
  it.each([
    ['PageStrip', PageStrip],
    ['PageDots', PageDots],
  ])('%s: the last one left is the current one', (_, Pages) => {
    const { container, rerender } = render(<Pages count={5} defaultPage={4} />)
    rerender(<Pages count={3} defaultPage={4} />)
    const cards = [...container.querySelectorAll('button')]
    expect(cards.map((c) => c.getAttribute('aria-current'))).toEqual([null, null, 'page'])
  })
  it('PageStrip: a card held meanwhile tells the app’s latest onMove, and nothing once its page is gone', () => {
    const [first, latest] = [vi.fn(), vi.fn()]
    let n = 0
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
      () => new DOMRect((n++ % 4) * 40, 0, 34, 52),
    )
    const { container, rerender } = render(<PageStrip count={4} onMove={first} />)
    const drag = (then: () => void) => {
      n = 0
      const card = container.querySelectorAll('button')[0] as HTMLElement
      fireEvent.pointerDown(card, { button: 0, pointerId: 1, clientX: 17, clientY: 26 })
      fireEvent.pointerMove(window, { pointerId: 1, clientX: 137, clientY: 26 })
      then()
      fireEvent.pointerUp(window, { pointerId: 1 })
    }
    drag(() => rerender(<PageStrip count={4} onMove={latest} />))
    expect(first).not.toHaveBeenCalled()
    expect(latest.mock.calls).toEqual([[0, 3]])
    drag(() => rerender(<PageStrip count={2} onMove={latest} />))
    expect(latest).toHaveBeenCalledOnce()
  })
})

describe('a toast without an end', () => {
  it('`Infinity` stays, in the queue and on its own', () => {
    vi.useFakeTimers()
    const toaster = createToaster()
    const onClose = vi.fn()
    const { container } = render(
      <>
        <ToastRegion toaster={toaster} />
        <Toast title="Own" auto duration={Number.POSITIVE_INFINITY} onClose={onClose} />
      </>,
    )
    act(() => void toaster.show({ title: 'Queued', duration: Number.POSITIVE_INFINITY }))
    act(() => void vi.advanceTimersByTime(60_000))
    expect(screen.getByText('Queued')).toBeTruthy()
    expect(onClose).not.toHaveBeenCalled()
    expect(container.querySelector('[data-auto]')).toBeNull()
  })
})

it('a dialog opened from another that closes first returns the focus to where that one would', () => {
  function App() {
    const [open, setOpen] = useState({ a: false, b: false })
    return (
      <>
        <button type="button" onClick={() => setOpen({ a: true, b: false })}>
          Start
        </button>
        <Dialog open={open.a} title="A" onClose={() => {}}>
          <button type="button" onClick={() => setOpen({ a: true, b: true })}>
            Next
          </button>
        </Dialog>
        <Dialog open={open.b} title="B" onClose={() => {}}>
          <button type="button" onClick={() => setOpen({ a: false, b: true })}>
            Drop A
          </button>
          <button type="button" onClick={() => setOpen({ a: false, b: false })}>
            Done
          </button>
        </Dialog>
      </>
    )
  }
  render(<App />)
  for (const name of ['Start', 'Next', 'Drop A', 'Done']) {
    act(() => screen.getByText(name).focus())
    fireEvent.click(screen.getByText(name))
  }
  expect(document.activeElement).toBe(screen.getByText('Start'))
})

it('TreeSelect: a disabled first section starts closed and stays so; switched on, it is open', () => {
  const tree = (disabled: boolean) => (
    <TreeSelect
      sections={[{ id: 's', name: 'Reports', icon: 'folder', total: 1, rows: [{ path: 'r', name: 'Row' }], disabled }]}
    />
  )
  const { rerender } = render(tree(true))
  expect(screen.queryByText('Row')).toBeNull()
  rerender(tree(false))
  expect(screen.getByText('Row')).toBeTruthy()
})
