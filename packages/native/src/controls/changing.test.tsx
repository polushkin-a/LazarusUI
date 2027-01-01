// Controls whose props change while they are in use, and values out of the ordinary (web: components/changing.test).
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { PanResponder, type PanResponderCallbacks } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { PageDots } from '../grid/PageDots'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { FloatingTabBar } from './floatbar'
import { ConnectedGroup, ScrollableTabs } from './groups'
import { Segmented, Tabs } from './nav'
import { NumberField } from './numberfield'
import { PageStrip } from './pages'
import { RadioGroup } from './radio'
import { RangeSlider } from './rangeslider'
import { SecretField } from './secret'
import { Select } from './select'
import { ShortcutRecorder } from './shortcut'
import { TimePicker } from './timepicker'
import { Toast } from './toast'

const t = getTheme('palenight', 'dark')
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('Select: picking the chosen option again is no change, and closes the list', () => {
  const onChange = vi.fn()
  const options = ['a', 'b'].map((value) => ({ value, label: value.toUpperCase() }))
  render(<Select options={options} defaultValue="b" defaultOpen onChange={onChange} label="x" />)
  fireEvent.click(screen.getByRole('option', { name: 'B' }))
  expect(screen.queryByRole('option')).toBeNull()
  expect(onChange).not.toHaveBeenCalled()
})

describe('NumberField', () => {
  it.each([
    [3, '7', '1,27', 127],
    [0, '1,2', '1,2', 1.2],
  ] as const)('replacing the selection from %i with %s', (start, data, value, expected) => {
    const onChange = vi.fn()
    render(<NumberField defaultValue={1235} locale="en-US" onChange={onChange} />)
    const input = document.querySelector('input') as HTMLInputElement
    act(() => input.focus())
    input.setSelectionRange(start, 5)
    fireEvent(
      input,
      new InputEvent('beforeinput', { inputType: start ? 'insertText' : 'insertFromPaste', data, bubbles: true }),
    )
    fireEvent.change(input, { target: { value } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenCalledWith(expected)
  })
  it('uses the selection reported by the phone without a browser beforeinput event', () => {
    const onChange = vi.fn()
    render(<NumberField defaultValue={1235} locale="en-US" onChange={onChange} />)
    const input = document.querySelector('input') as HTMLInputElement
    act(() => input.focus())
    input.setSelectionRange(3, 5)
    fireEvent.select(input)
    fireEvent.change(input, { target: { value: '1,27' } })
    fireEvent.blur(input)
    expect(onChange).toHaveBeenCalledWith(127)
  })
  it('switched to read-only under a held button stops stepping', () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { rerender } = render(<NumberField defaultValue={1} onChange={onChange} />)
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Increase' }))
    act(() => void vi.advanceTimersByTime(600))
    const n = onChange.mock.calls.length
    expect(n).toBeGreaterThan(0)
    rerender(<NumberField defaultValue={1} onChange={onChange} readOnly />)
    act(() => void vi.advanceTimersByTime(2000))
    expect(onChange.mock.calls.length).toBe(n)
  })
  it('…and so do buttons that are taken away', () => {
    vi.useFakeTimers()
    const onChange = vi.fn()
    const { rerender } = render(<NumberField defaultValue={1} onChange={onChange} />)
    fireEvent.mouseDown(screen.getByRole('button', { name: 'Increase' }))
    act(() => void vi.advanceTimersByTime(600))
    const n = onChange.mock.calls.length
    expect(n).toBeGreaterThan(0)
    rerender(<NumberField defaultValue={1} onChange={onChange} hideButtons />)
    act(() => void vi.advanceTimersByTime(2000))
    expect(onChange.mock.calls.length).toBe(n)
  })
  it('no number is an empty field', () => {
    render(<NumberField value={Number.NaN} />)
    expect(document.querySelector('input')?.value).toBe('')
  })
})

it('RangeSlider: ends given the wrong way round stand in order', () => {
  render(<RangeSlider value={[80, 20]} />)
  expect(screen.getAllByRole('slider').map((s) => s.getAttribute('aria-valuenow'))).toEqual(['20', '80'])
})

it('DatePicker: a date with its time is shown as it is, not as another date', () => {
  render(<DatePicker label="d" value="2026-03-04T10:00:00Z" />)
  expect(document.querySelector('input')?.value).toBe('2026-03-04T10:00:00Z')
})

it('Toast: `Infinity` stays', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  render(<Toast title="x" auto duration={Number.POSITIVE_INFINITY} onClose={onClose} />)
  act(() => void vi.advanceTimersByTime(60_000))
  expect(onClose).not.toHaveBeenCalled()
})

describe('pages that are taken away', () => {
  it.each([
    ['PageStrip', PageStrip],
    ['PageDots', PageDots],
  ])('%s: the last one left is the current one', (_, Pages) => {
    const change = vi.fn()
    const { rerender } = render(<Pages t={t} count={5} defaultPage={4} onPageChange={change} />)
    rerender(<Pages t={t} count={3} defaultPage={4} onPageChange={change} />)
    expect(screen.getAllByRole('button').map((c) => c.getAttribute('aria-current'))).toEqual([null, null, 'page'])
    fireEvent.click(screen.getAllByRole('button')[2] as HTMLElement)
    expect(change).not.toHaveBeenCalled()
  })
  it('PageStrip: a card held over a page that is gone moves nowhere', () => {
    const make = vi.spyOn(PanResponder, 'create')
    const onMove = vi.fn()
    const { container, rerender } = render(<PageStrip count={3} onMove={onMove} />)
    act(() => {
      ;[...(container.firstElementChild as Element).children].forEach((c, i) => {
        const el = c as Element & { __reactLayoutHandler?: (e: unknown) => void }
        el.__reactLayoutHandler?.({ nativeEvent: { layout: { x: i * 40, y: 0, width: 34, height: 52 } } })
      })
    })
    const pan = make.mock.calls[0]?.[0] as Required<PanResponderCallbacks>
    const [e, g] = [{} as never, { dx: 80, dy: 0 } as never]
    act(() => pan.onPanResponderGrant(e, g))
    act(() => void pan.onPanResponderMove(e, g))
    rerender(<PageStrip count={2} onMove={onMove} />)
    act(() => pan.onPanResponderRelease(e, g))
    expect(onMove).not.toHaveBeenCalled()
  })
})

describe('a field turned off while its list is open', () => {
  const options = [{ value: 'a', label: 'A' }]
  const PICKERS: [string, (p: { disabled?: boolean; onOpenChange: (on: boolean) => void }) => ReactElement][] = [
    ['Select', (p) => <Select {...p} options={options} defaultOpen />],
    ['Combobox', (p) => <Combobox {...p} options={options} defaultOpen />],
    ['DatePicker', (p) => <DatePicker {...p} defaultOpen />],
    ['TimePicker', (p) => <TimePicker {...p} defaultOpen />],
    ['DateRangePicker', (p) => <DateRangePicker {...p} defaultOpen />],
  ]
  it.each(PICKERS)('%s: closes it for good', (_, field) => {
    const onOpenChange = vi.fn()
    const at = (disabled: boolean) => field({ disabled, onOpenChange })
    const count = () => document.querySelectorAll('*').length
    const { rerender } = render(at(false))
    const open = count()
    rerender(at(true))
    rerender(at(false))
    expect(count()).toBeLessThan(open)
    expect(onOpenChange.mock.calls).toEqual([[false]])
  })
})

it('a press on what is chosen is no change; a tab bar still hears it', () => {
  const heard = vi.fn()
  const o = ['a', 'b'].map((value) => ({ value, label: value, icon: 'add' }))
  const p = { options: o, defaultValue: 'a', onChange: heard }
  const all: [ReactElement, string][] = [
    [<RadioGroup key="" {...p} />, 'radio'],
    [<Segmented key="" {...p} />, 'radio'],
    [<ConnectedGroup key="" {...p} />, 'radio'],
    [<Tabs key="" {...p} />, 'tab'],
    [<ScrollableTabs key="" {...p} />, 'tab'],
    [<PageDots key="" t={t} count={2} onPageChange={heard} />, 'button'],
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

it('SecretField: turned off it shows nothing', () => {
  const at = (off: boolean) => <SecretField label="s" defaultValue="hunter2hunter2" defaultEditing disabled={off} />
  const { rerender } = render(at(false))
  const kind = () => document.querySelector('input')?.type
  fireEvent.click(screen.getByRole('button'))
  expect(kind()).toBe('text')
  rerender(at(true))
  fireEvent.click(screen.getByRole('button'))
  expect(kind()).toBe('password')
})

it('ShortcutRecorder: the key that armed it, still held down, is not recorded', () => {
  const onChange = vi.fn()
  render(<ShortcutRecorder onChange={onChange} />)
  fireEvent.click(screen.getAllByRole('button')[0] as HTMLElement)
  fireEvent.keyDown(document, { key: 'Enter', repeat: true })
  expect(onChange).not.toHaveBeenCalled()
  fireEvent.keyDown(document, { key: 'Enter' })
  expect(onChange).toHaveBeenCalledTimes(1)
})
