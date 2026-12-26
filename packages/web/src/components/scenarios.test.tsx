// Handlers left out, zeros as content, keys inside a form, focus that must not be lost.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { Accordion } from './accordion'
import { Alert } from './alert'
import { Breadcrumbs } from './breadcrumbs'
import { Card } from './card'
import { Check } from './check'
import { Dialog } from './dialog'
import { EmptyState } from './emptystate'
import { FieldLabel } from './fieldlabel'
import { FloatingTabBar } from './floatbar'
import { ListRow } from './listrow'
import { RadioGroup } from './radio'
import { ScrollableTabs } from './scrolltabs'
import { Select } from './select'
import { ShortcutRecorder } from './shortcut'
import { Stepper } from './stepper'
import { Toast } from './toast'
import { TreeSelect } from './tree'

const button = (name: string) => screen.getByRole('button', { name })
const names = () => screen.queryAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)

describe('a zero is content', () => {
  const item = { value: 'a', title: 'A', sub: 0, content: null }
  it.each([
    ['ListRow sub', <ListRow key="1" title="T" sub={0} />, 'vsl-list-row__sub'],
    ['ListRow value', <ListRow key="2" title="T" value={0} />, 'vsl-list-row__value'],
    ['ListRow right', <ListRow key="3" title="T" right={0} />, 'vsl-list-row__right'],
    ['Accordion sub', <Accordion key="4" items={[item]} />, 'vsl-accordion__sub'],
    ['Alert', <Alert key="5">{0}</Alert>, 'vsl-alert__text'],
    ['Card title', <Card key="6" title={0} />, 'vsl-card__title'],
    ['Card footer', <Card key="7" footer={0} />, 'vsl-card__footer'],
    ['EmptyState text', <EmptyState key="8" title="T" text={0} />, 'vsl-empty-state__text'],
    ['FieldLabel kind', <FieldLabel key="9" label="L" kind={0} />, 'vsl-field-label__kind'],
    ['RadioGroup sub', <RadioGroup key="10" cards options={[{ value: 'a', label: 'A', sub: 0 }]} />, '__sub'],
    ['Toast text', <Toast key="11" title="T" text={0} />, 'vsl-toast__text'],
  ])('%s', (_, ui, part) => {
    render(ui)
    expect((screen.getByText('0') as HTMLElement).className).toContain(part)
  })
})

describe('nothing that does nothing', () => {
  it('Breadcrumbs: a back square and crumbs to press only with their handlers', () => {
    const { rerender } = render(<Breadcrumbs path={['A', 'B']} />)
    expect(names()).toEqual([])
    rerender(<Breadcrumbs path={['A', 'B']} onBack={() => {}} />)
    expect(names()).toEqual(['Back'])
    rerender(<Breadcrumbs path={['A', 'B']} onNavigate={() => {}} />)
    expect(names()).toEqual(['A'])
  })

  it('Dialog: with one of onClose and onConfirm there is one button, which calls it and has the focus', () => {
    const [close, confirm] = [vi.fn(), vi.fn()]
    const { rerender } = render(<Dialog key="a" open title="Done" onClose={close} />)
    expect([names(), document.activeElement]).toEqual([['OK'], button('OK')])
    fireEvent.click(button('OK'))
    rerender(<Dialog key="b" open title="Done" tone="crit" onConfirm={confirm} />)
    expect([names(), document.activeElement]).toEqual([['OK'], button('OK')])
    fireEvent.click(button('OK'))
    expect([close.mock.calls.length, confirm.mock.calls.length]).toEqual([1, 1])
    rerender(<Dialog key="c" open title="Done" tone="crit" onClose={close} onConfirm={confirm} />)
    expect([names(), document.activeElement]).toEqual([['Cancel', 'OK'], button('Cancel')])
  })

  it('TreeSelect: ticking an empty section changes nothing', () => {
    const onChange = vi.fn()
    const { container } = render(
      <TreeSelect sections={[{ id: 's', name: 'Empty', icon: 'folder', rows: [] }]} onChange={onChange} />,
    )
    fireEvent.click(container.querySelector('.vsl-tree-select__box') as Element)
    fireEvent.keyDown(screen.getByRole('treeitem'), { key: ' ' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a disabled Select opens no picker either', () => {
    const onBrowse = vi.fn()
    render(<Select options={[]} onBrowse={onBrowse} disabled />)
    fireEvent.click(button('Browse'))
    expect(onBrowse).not.toHaveBeenCalled()
  })

  it('a presentational Check puts no `error` or `helper` on its element', () => {
    const { container } = render(<Check on error="No" helper="Yes" />)
    const names = container.querySelector('.vsl-check__box')?.getAttributeNames()
    expect(names).toContain('class')
    expect(names).not.toContain('helper')
    expect(names).not.toContain('error')
  })
})

describe('keys', () => {
  it('Select: Enter in the filter box without a match submits no form', () => {
    render(<Select searchable options={[{ value: 'a', label: 'A' }]} defaultOpen />)
    const box = screen.getByRole('combobox')
    fireEvent.change(box, { target: { value: 'zzz' } })
    expect(fireEvent.keyDown(box, { key: 'Enter' })).toBe(false)
  })

  it('Stepper: the Enter that opens the typing ends there', () => {
    render(<Stepper defaultValue={5} />)
    expect(fireEvent.keyDown(screen.getByRole('spinbutton'), { key: 'Enter' })).toBe(false)
    expect(document.activeElement?.tagName).toBe('INPUT')
  })

  it('Stepper: turned off while a number is typed, it stops the typing', () => {
    const { rerender } = render(<Stepper value={5} />)
    fireEvent.click(screen.getByRole('spinbutton'))
    rerender(<Stepper value={5} disabled />)
    expect(screen.queryByRole('textbox')).toBeNull()
    rerender(<Stepper value={5} />)
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('ShortcutRecorder: Clear by the keyboard leaves the focus on the pad; turned off, it disarms', () => {
    const { rerender } = render(<ShortcutRecorder defaultCombo={['Ctrl', 'K']} />)
    act(() => button('Clear').focus())
    fireEvent.click(button('Clear'))
    expect(document.activeElement).toBe(screen.getByRole('button'))
    fireEvent.click(screen.getByRole('button'))
    expect(button('Cancel')).toBeTruthy()
    rerender(<ShortcutRecorder defaultCombo={['Ctrl', 'K']} disabled />)
    rerender(<ShortcutRecorder defaultCombo={['Ctrl', 'K']} />)
    expect(screen.queryByRole('button', { name: 'Cancel' })).toBeNull()
  })
})

it('ScrollableTabs: a tab chosen from outside comes into sight, clear of the arrow', () => {
  const options = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
  const { container, rerender } = render(<ScrollableTabs options={options} value="a" />)
  const strip = container.querySelector('.vsl-scrollable-tabs__strip') as HTMLElement
  strip.style.scrollPaddingLeft = '40px'
  vi.spyOn(strip, 'scrollWidth', 'get').mockReturnValue(600)
  vi.spyOn(strip, 'clientWidth', 'get').mockReturnValue(200)
  vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 32))
  vi.spyOn(screen.getByRole('tab', { name: 'c' }), 'getBoundingClientRect').mockReturnValue(
    new DOMRect(400, 0, 100, 32),
  )
  rerender(<ScrollableTabs options={options} value="c" />)
  expect(strip.scrollLeft).toBe(340) // 500 − 200 + 40
})

it('Toast: a pointer that left while it had no countdown doesn’t hold the next one', () => {
  vi.useFakeTimers()
  const onClose = vi.fn()
  const { rerender } = render(<Toast title="T" auto duration={2} onClose={onClose} />)
  const toast = screen.getByRole('status')
  fireEvent.pointerEnter(toast)
  rerender(<Toast title="T" duration={2} onClose={onClose} />)
  fireEvent.pointerLeave(toast)
  rerender(<Toast title="T" auto duration={2} onClose={onClose} />)
  act(() => void vi.advanceTimersByTime(3000))
  expect(onClose).toHaveBeenCalled()
  vi.useRealTimers()
})

it('FloatingTabBar: takes a ref and still measures its labels', () => {
  const ref = createRef<HTMLDivElement>()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 50, 20))
  const { container } = render(<FloatingTabBar ref={ref} options={[{ value: 'a', label: 'A', icon: 'home' }]} />)
  expect(ref.current).toBe(container.firstElementChild)
  expect(screen.getByRole('tab').style.getPropertyValue('--_w')).toContain('50px')
  vi.restoreAllMocks()
})
