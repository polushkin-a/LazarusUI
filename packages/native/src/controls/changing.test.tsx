// Controls whose props change while they are in use, and values out of the ordinary (web: components/changing.test).
import { act, fireEvent, render, screen } from '@testing-library/react'
import { PanResponder, type PanResponderCallbacks } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@vessel-ui/core'
import { PageDots } from '../grid/PageDots'
import { DatePicker } from './datepicker'
import { NumberField } from './numberfield'
import { PageStrip } from './pages'
import { RangeSlider } from './rangeslider'
import { Select } from './select'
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
    const { rerender } = render(<Pages t={t} count={5} defaultPage={4} />)
    rerender(<Pages t={t} count={3} defaultPage={4} />)
    expect(screen.getAllByRole('button').map((c) => c.getAttribute('aria-current'))).toEqual([null, null, 'page'])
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
