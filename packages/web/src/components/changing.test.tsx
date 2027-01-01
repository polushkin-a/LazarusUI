// Controls whose props change while they are in use: options from a server, limits, a field switched to read-only.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { type ReactElement, useState } from 'react'
import { createToaster } from '@unspoken/vessel-ui-core'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Calendar } from './calendar'
import { Combobox } from './combobox'
import { ConnectedGroup } from './connectedgroup'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { Dialog } from './dialog'
import { Fader } from './fader'
import { FloatingTabBar } from './floatbar'
import { IconGrid } from './icongrid'
import { NumberField } from './numberfield'
import { TreeSelect } from './tree'
import { PageDots } from './pagedots'
import { PageStrip } from './pages'
import { RadioGroup } from './radio'
import { RangeSlider } from './rangeslider'
import { ScrollableTabs } from './scrolltabs'
import { SecretField } from './secret'
import { Segmented } from './segmented'
import { Select } from './select'
import { HueSlider, Slider } from './slider'
import { Stepper } from './stepper'
import { Tabs } from './tabs'
import { TimePicker } from './timepicker'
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
    const change = vi.fn()
    const { container, rerender } = render(<Pages count={5} defaultPage={4} onPageChange={change} />)
    rerender(<Pages count={3} defaultPage={4} onPageChange={change} />)
    const cards = [...container.querySelectorAll('button')]
    expect(cards.map((c) => c.getAttribute('aria-current'))).toEqual([null, null, 'page'])
    fireEvent.click(screen.getAllByRole('button')[2] as HTMLElement)
    expect(change).not.toHaveBeenCalled()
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

describe('a field turned off while its list is open', () => {
  const PICKERS: [string, (p: { disabled?: boolean; onOpenChange: (on: boolean) => void }) => ReactElement][] = [
    ['Select', (p) => <Select {...p} options={opts('a')} defaultOpen />],
    ['Combobox', (p) => <Combobox {...p} options={opts('a')} defaultOpen />],
    ['DatePicker', (p) => <DatePicker {...p} defaultOpen />],
    ['TimePicker', (p) => <TimePicker {...p} defaultOpen />],
    ['DateRangePicker', (p) => <DateRangePicker {...p} defaultOpen />],
  ]
  const shown = () => document.querySelectorAll('[role=listbox], [role=grid]').length
  it.each(PICKERS)('%s: closes it for good, by its prop and by a fieldset', async (_, field) => {
    for (const around of [false, true]) {
      const onOpenChange = vi.fn()
      const at = (off: boolean) => (
        <fieldset disabled={around && off}>{field({ disabled: !around && off, onOpenChange })}</fieldset>
      )
      const { rerender, unmount } = render(at(false))
      expect(shown()).toBe(1)
      await act(async () => rerender(at(true)))
      expect([around, shown()]).toEqual([around, 0])
      await act(async () => rerender(at(false)))
      expect([around, shown(), onOpenChange.mock.calls]).toEqual([around, 0, [[false]]])
      unmount()
    }
  })
})

it('a press on what is chosen is no change; a tab bar still hears it', () => {
  const o = [
    { value: 'a', label: 'A', icon: 'add' },
    { value: 'b', label: 'B', icon: 'close' },
  ]
  const heard = vi.fn()
  const p = { options: o, defaultValue: 'a', onChange: heard }
  const all: [ReactElement, string][] = [
    [<RadioGroup key="" {...p} />, 'radio'],
    [<Segmented key="" {...p} />, 'radio'],
    [<ConnectedGroup key="" {...p} />, 'radio'],
    [<Tabs key="" {...p} />, 'tab'],
    [<ScrollableTabs key="" {...p} />, 'tab'],
    [<IconGrid key="" icons={['add', 'close']} defaultValue="add" onChange={heard} />, 'radio'],
    [<PageDots key="" count={2} onPageChange={heard} />, 'button'],
    [<PageStrip key="" count={2} onPageChange={heard} />, 'button'],
  ]
  for (const [ui, role] of all) {
    const { unmount } = render(ui)
    const [first, second] = screen.getAllByRole(role) as [HTMLElement, HTMLElement]
    fireEvent.click(first)
    expect(heard).not.toHaveBeenCalled()
    fireEvent.click(second)
    expect(heard).toHaveBeenCalledTimes(1)
    heard.mockClear()
    unmount()
  }
  render(<FloatingTabBar {...p} />)
  fireEvent.click(screen.getAllByRole('tab')[0] as HTMLElement)
  expect(heard.mock.calls).toEqual([['a']])
})

it('a key with Alt, Ctrl or ⌘ is the browser’s: nothing moves, nothing is taken', () => {
  const heard = vi.fn()
  const p = { defaultValue: 5, onChange: heard }
  render(
    <>
      <Slider {...p} />
      <HueSlider {...p} />
      <Fader label="F" {...p} />
      <RangeSlider defaultValue={[2, 8]} onChange={heard} />
      <Stepper {...p} />
      <NumberField {...p} />
      <Calendar defaultValue="2026-03-10" onChange={heard} />
    </>,
  )
  const controls = [...screen.getAllByRole('slider'), ...screen.getAllByRole('spinbutton'), screen.getByRole('grid')]
  expect(controls).toHaveLength(8)
  for (const el of controls)
    for (const mod of ['altKey', 'ctrlKey', 'metaKey'])
      for (const key of ['ArrowLeft', 'ArrowUp', 'Home', 'PageUp'])
        expect(fireEvent.keyDown(el, { key, [mod]: true })).toBe(true)
  expect(heard).not.toHaveBeenCalled()
  expect(fireEvent.keyDown(controls[0] as Element, { key: 'ArrowLeft' })).toBe(false)
})

it('modified arrows do not open a list or calendar', () => {
  const { container } = render(
    <>
      <DatePicker />
      <TimePicker />
      <DateRangePicker />
      <Combobox options={[]} />
      <Select options={[]} />
    </>,
  )
  const fields = container.querySelectorAll('input:not([type=hidden]), .vsl-select__head')
  expect(fields).toHaveLength(6)
  for (const field of fields)
    for (const mod of ['altKey', 'ctrlKey', 'metaKey'])
      expect(fireEvent.keyDown(field, { key: 'ArrowDown', [mod]: true })).toBe(true)
})

describe('a limit that moves under a drag', () => {
  it.each([
    ['Slider', (max: number, end: () => void) => <Slider max={max} defaultValue={10} onChangeEnd={end} />, 50],
    [
      'RangeSlider',
      (max: number, end: () => void) => <RangeSlider max={max} defaultValue={[10, 60]} onChangeEnd={end} />,
      [10, 50],
    ],
  ] as const)('%s: it ends on the value that is shown', (_, ui, last) => {
    const end = vi.fn()
    const { rerender } = render(ui(100, end))
    const track = screen.getAllByRole('slider')[0]?.closest('.vsl-range__track, .vsl-slider__track, [role=slider]')
    const el = (_ === 'Slider' ? track : track?.parentElement) as HTMLElement
    el.getBoundingClientRect = () => new DOMRect(0, 0, 100, 10)
    fireEvent.pointerDown(el, { button: 0, pointerId: 1, clientX: 90 })
    rerender(ui(50, end))
    fireEvent.pointerUp(el, { pointerId: 1, clientX: 90 })
    expect(end.mock.calls).toEqual([[last]])
  })
})

it('NumberField: Ctrl+Enter, by which an app may send its form, reads what is typed too', () => {
  const onChange = vi.fn()
  render(<NumberField defaultValue={1} onChange={onChange} />)
  fireEvent.change(screen.getByRole('spinbutton'), { target: { value: '7' } })
  fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'Enter', ctrlKey: true })
  expect(onChange.mock.calls).toEqual([[7]])
})

it('NumberField: what is typed over a part of it is an edit, what is pasted over all of it another number', () => {
  render(<NumberField defaultValue={1235} locale="en-US" />)
  const el = screen.getByRole('spinbutton') as HTMLInputElement
  const put = (from: number, to: number, inputType: string, text: string) => {
    act(() => el.focus())
    el.setSelectionRange(from, to)
    fireEvent(el, new InputEvent('beforeinput', { inputType, bubbles: true }))
    fireEvent.change(el, { target: { value: text } })
    const now = el.getAttribute('aria-valuenow')
    fireEvent.keyDown(el, { key: 'Escape' })
    return now
  }
  expect([put(3, 5, 'insertText', '1,27'), put(0, 5, 'insertFromPaste', '1,27')]).toEqual(['127', '1.27'])
  // A browser that fills the field in says nothing of what was selected.
  expect(put(5, 5, 'insertReplacementText', '7,5')).toBe('7.5')
})

it('SecretField: turned off it shows nothing', () => {
  const at = (off: boolean) => <SecretField defaultValue="hunter2hunter2" defaultEditing disabled={off} />
  const { rerender } = render(at(false))
  const kind = () => document.querySelector('input')?.type
  fireEvent.click(screen.getByRole('button'))
  expect(kind()).toBe('text')
  rerender(at(true))
  fireEvent.click(screen.getByRole('button'))
  expect(kind()).toBe('password')
})
