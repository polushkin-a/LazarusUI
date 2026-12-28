// `open`, `defaultOpen` and `onOpenChange` on the fields that open something, and `open` on Dialog.
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { Dialog } from './dialog'
import { Select } from './select'
import { TextArea, TextField } from './textfield'
import { TimePicker } from './timepicker'

type OpenProps = { open?: boolean; defaultOpen?: boolean; onOpenChange?: (open: boolean) => void; disabled?: boolean }
const options = [
  { value: 'a', label: 'A' },
  { value: 'b', label: 'B' },
]
const pickers: [string, (p: OpenProps) => ReactElement, () => HTMLElement, string][] = [
  ['Select', (p) => <Select aria-label="S" options={options} {...p} />, () => screen.getByRole('button'), 'listbox'],
  [
    'Combobox',
    (p) => <Combobox aria-label="C" options={options} {...p} />,
    () => screen.getByRole('combobox'),
    'listbox',
  ],
  [
    'DatePicker',
    (p) => <DatePicker aria-label="D" {...p} />,
    () => screen.getByRole('button', { name: 'Choose a date' }),
    'dialog',
  ],
  [
    'DateRangePicker',
    (p) => <DateRangePicker aria-label="R" {...p} />,
    () => screen.getByRole('button', { name: 'Choose dates' }),
    'dialog',
  ],
  [
    'TimePicker',
    (p) => <TimePicker aria-label="T" {...p} />,
    () => screen.getByRole('button', { name: 'Choose a time' }),
    'dialog',
  ],
]

describe.each(pickers)('%s', (_, ui, trigger, role) => {
  const shown = () => screen.queryByRole(role) !== null

  it('opens by itself and reports each change once', () => {
    const onOpenChange = vi.fn()
    render(ui({ onOpenChange }))
    expect([shown(), onOpenChange.mock.calls]).toEqual([false, []])
    act(() => trigger().focus())
    fireEvent.click(trigger())
    expect([shown(), onOpenChange.mock.calls]).toEqual([true, [[true]]])
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect([shown(), onOpenChange.mock.calls]).toEqual([false, [[true], [false]]])
  })

  it('defaultOpen starts it open; a disabled one stays shut', () => {
    const { unmount } = render(ui({ defaultOpen: true }))
    expect(shown()).toBe(true)
    unmount()
    render(ui({ defaultOpen: true, disabled: true }))
    expect(shown()).toBe(false)
  })

  it('open: the app decides', () => {
    const onOpenChange = vi.fn()
    const { rerender } = render(ui({ open: false, onOpenChange }))
    fireEvent.click(trigger())
    expect([shown(), onOpenChange.mock.calls]).toEqual([false, [[true]]])
    rerender(ui({ open: true, onOpenChange }))
    expect([shown(), onOpenChange.mock.calls.length]).toEqual([true, 1])
    rerender(ui({ open: false, onOpenChange }))
    expect([shown(), onOpenChange.mock.calls.length]).toEqual([false, 1])
  })
})

it('a list opened by the app marks the chosen option', () => {
  const list = (open: boolean) => (
    <>
      <Select aria-label="1" options={options} defaultValue="b" open={open} searchable />
      <Combobox aria-label="2" options={options} defaultValue="b" open={open} />
    </>
  )
  render(list(false)).rerender(list(true))
  const active = screen.getAllByRole('combobox').map((box) => box.getAttribute('aria-activedescendant') ?? '-')
  expect(active.map((id) => document.getElementById(id)?.textContent)).toEqual(['B', 'B'])
})

it('a Combobox the app opened has the focus, so Esc and a press elsewhere close it', () => {
  const onOpenChange = vi.fn()
  render(<Combobox aria-label="C" options={options} defaultOpen onOpenChange={onOpenChange} />)
  const box = screen.getByRole('combobox')
  expect(document.activeElement).toBe(box)
  act(() => box.blur())
  expect([screen.queryByRole('listbox'), onOpenChange.mock.calls]).toEqual([null, [[false]]])
})

it('a Combobox opens on the chosen option again after the app has closed it', () => {
  const list = (open: boolean) => <Combobox aria-label="C" options={options} value="a" open={open} />
  const { rerender } = render(list(true))
  const box = screen.getByRole('combobox')
  const marked = () => document.getElementById(box.getAttribute('aria-activedescendant') ?? '-')?.textContent
  fireEvent.keyDown(box, { key: 'ArrowDown' })
  expect(marked()).toBe('B')
  rerender(list(false))
  rerender(list(true))
  expect(marked()).toBe('A')
})

it('a Select closed by the app gives the focus back to its pill, but takes it from nothing else', () => {
  const list = (open: boolean) => (
    <>
      <Select aria-label="S" options={options} open={open} />
      <input aria-label="other" />
    </>
  )
  const { rerender } = render(list(true))
  expect(document.activeElement?.getAttribute('role')).toBe('option')
  rerender(list(false))
  expect(document.activeElement).toBe(screen.getByRole('button'))
  rerender(list(true))
  act(() => screen.getByRole('textbox').focus())
  rerender(list(false))
  expect(document.activeElement).toBe(screen.getByRole('textbox'))
})

describe('Dialog', () => {
  it('is there only while open; it asks to close and leaves it to the app', () => {
    const [onClose, onConfirm] = [vi.fn(), vi.fn()]
    const ask = (open: boolean) => (
      <Dialog open={open} title="Send it?" text="Now." onClose={onClose} onConfirm={onConfirm}>
        <p>More</p>
      </Dialog>
    )
    const { rerender } = render(ask(false))
    expect(screen.queryByRole('dialog')).toBeNull()
    rerender(ask(true))
    const box = screen.getByRole('dialog', { name: 'Send it?' })
    expect(box.textContent).toBe('Send it?Now.MoreCancelOK')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    fireEvent.click(screen.getByRole('button', { name: 'OK' }))
    expect([onClose.mock.calls.length, onConfirm.mock.calls.length]).toEqual([1, 1])
    expect(screen.queryByRole('dialog')).not.toBeNull()
    rerender(ask(false))
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('looks like nothing in particular until it is told that it destroys something', () => {
    const { container, rerender } = render(<Dialog open inline title="Send it?" />)
    const confirm = () => screen.getAllByRole('button')[1] as HTMLElement
    expect([container.querySelector('svg'), confirm().dataset.variant]).toEqual([null, 'filled'])
    rerender(<Dialog open inline title="Delete it?" tone="crit" icon="delete" confirmLabel="Delete" />)
    expect([container.querySelector('svg') !== null, confirm().dataset.variant]).toEqual([true, 'danger'])
    expect([confirm().textContent, screen.queryByRole('alertdialog') !== null]).toEqual(['Delete', true])
  })
})

it('only a change is news: not a press on an open Combobox, nor leaving a shut one', () => {
  const onOpenChange = vi.fn()
  render(<Combobox aria-label="C" options={options} onOpenChange={onOpenChange} />)
  const box = screen.getByRole('combobox')
  act(() => box.focus())
  act(() => box.blur())
  expect(onOpenChange).not.toHaveBeenCalled()
  fireEvent.click(box)
  fireEvent.click(box)
  expect(onOpenChange.mock.calls).toEqual([[true]])
})

it('maxLength stops the typing and counts it', () => {
  render(<TextArea label="Note" defaultValue="abc" maxLength={5} />)
  const box = screen.getByRole('textbox') as HTMLTextAreaElement
  fireEvent.focus(box)
  expect([box.maxLength, screen.queryByText('3 / 5') !== null]).toEqual([5, true])
  render(<TextField label="Name" defaultValue="ab" maxLength={4} />)
  expect((screen.getByLabelText('Name') as HTMLInputElement).maxLength).toBe(4)
  expect(screen.queryByText('2 / 4')).not.toBeNull()
})
