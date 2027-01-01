// `open`, `defaultOpen` and `onOpenChange` on the fields that open something, and `open` on Dialog.
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Text } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { VesselProvider } from '../theme/VesselProvider'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { TimePicker } from './timepicker'
import { Select } from './select'
import { Dialog } from './dialog'

type OpenProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean }
const t = getTheme('palenight', 'dark')
const themed = (ui: ReactElement) => <VesselProvider theme={t}>{ui}</VesselProvider>
const rgb = (hex: string) => {
  const el = document.createElement('div')
  render(<Text style={{ backgroundColor: hex }}>probe</Text>, { container: document.body.appendChild(el) })
  return (el.firstElementChild as HTMLElement).style.backgroundColor
}
const options = [
  { value: 'a', label: 'Aaa' },
  { value: 'b', label: 'Bbb' },
]
const press = (el: HTMLElement) => fireEvent.click(el)
/** What each one opens with. */
const pickers: [string, (p: OpenProps) => ReactElement, () => void, string][] = [
  [
    'Select',
    (p) => <Select value="" placeholder="S" options={options} onChange={() => {}} {...p} />,
    () => press(screen.getByRole('combobox')),
    'Aaa',
  ],
  [
    'Combobox',
    (p) => <Combobox label="C" options={options} {...p} />,
    () => act(() => screen.getByRole('combobox').focus()),
    'Aaa',
  ],
  [
    'DatePicker',
    (p) => <DatePicker label="D" locale="en" defaultValue="2030-03-05" {...p} />,
    () => press(screen.getByRole('button', { name: 'Choose a date' })),
    'March 2030',
  ],
  [
    'DateRangePicker',
    (p) => <DateRangePicker label="R" locale="en" defaultValue={['2030-03-05', '2030-04-05']} {...p} />,
    () => press(screen.getByRole('button', { name: 'Choose dates' })),
    'March 2030',
  ],
  [
    'TimePicker',
    (p) => <TimePicker label="T" locale="en" defaultValue="09:00" {...p} />,
    () => press(screen.getByRole('button', { name: 'Choose a time' })),
    '9:30 AM',
  ],
]

describe.each(pickers)('%s', (_, ui, trigger, inside) => {
  // A popover shows once its trigger is measured.
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 20, 80, 40))
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
  })
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })
  const shown = () => {
    act(() => vi.advanceTimersByTime(50))
    return screen.queryByText(inside) !== null
  }

  it('opens by itself and reports it', () => {
    const onOpenChange = vi.fn()
    render(themed(ui({ onOpenChange })))
    expect([shown(), onOpenChange.mock.calls]).toEqual([false, []])
    trigger()
    expect([shown(), onOpenChange.mock.calls]).toEqual([true, [[true]]])
  })

  it('defaultOpen starts it open; a disabled one stays shut', () => {
    const { unmount } = render(themed(ui({ defaultOpen: true })))
    expect(shown()).toBe(true)
    unmount()
    render(themed(ui({ defaultOpen: true, disabled: true })))
    expect(shown()).toBe(false)
  })

  it('open: the app decides', () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(themed(ui({ open: false, onOpenChange })))
    trigger()
    expect([shown(), onOpenChange.mock.calls]).toEqual([false, [[true]]])
    rerender(themed(ui({ open: true, onOpenChange })))
    expect([shown(), onOpenChange.mock.calls.length]).toEqual([true, 1])
    rerender(themed(ui({ open: false, onOpenChange })))
    expect(onOpenChange.mock.calls.length).toBe(1)
  })
})

it('Dialog: only while open, with your own content, and neutral until it is told otherwise', () => {
  const [onClose, onConfirm] = [vi.fn(), vi.fn()]
  const ask = (p: object) =>
    themed(
      <Dialog open inline title="Send it?" text="Now." onClose={onClose} onConfirm={onConfirm} {...p}>
        <Text>More</Text>
      </Dialog>,
    )
  const { container, rerender } = render(ask({ open: false }))
  expect(container.textContent).toBe('')
  rerender(ask({}))
  const filled = (text: string) => (screen.getByRole('button', { name: text }) as HTMLElement).style.backgroundColor
  expect([container.textContent, container.querySelector('svg')]).toEqual(['Send it?Now.MoreCancelOK', null])
  expect(filled('OK')).toBe(rgb(t.primary))
  fireEvent.click(screen.getByText('Cancel'))
  fireEvent.click(screen.getByText('OK'))
  expect([onClose.mock.calls.length, onConfirm.mock.calls.length]).toEqual([1, 1])
  rerender(ask({ tone: 'crit', icon: 'delete', confirmLabel: 'Delete' }))
  expect([container.querySelector('svg') !== null, screen.queryByText('Delete') !== null]).toEqual([true, true])
  expect(filled('Delete')).toBe(rgb(t.crit))
})
