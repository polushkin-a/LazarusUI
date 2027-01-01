// Popover, MenuButton, Drawer, ToastRegion.
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { createToaster } from '@unspoken/vessel-ui-core'
import { TOAST_EXIT_MS } from '@unspoken/vessel-ui-core/internal'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, IconButton } from './buttons'
import { Dialog } from './dialog'
import { Drawer } from './drawer'
import { MenuButton } from './menubutton'
import { Popover } from './popover'
import { Select } from './select'
import { ToastRegion } from './toastregion'

const button = (name: string | RegExp) => screen.getByRole('button', { name })
const focused = () => document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent

describe('Popover', () => {
  const form = (
    <Popover title="Rename" trigger={<Button>Open</Button>}>
      {(close) => (
        <>
          <input aria-label="Name" />
          <Button onClick={close}>Save</Button>
        </>
      )}
    </Popover>
  )

  it('opens from its trigger, takes focus and gives it back on close and on Esc', () => {
    render(form)
    const trigger = button('Open')
    expect([trigger.getAttribute('aria-haspopup'), trigger.getAttribute('aria-expanded')]).toEqual(['dialog', 'false'])
    fireEvent.click(trigger)
    const card = screen.getByRole('dialog', { name: 'Rename' })
    expect([trigger.getAttribute('aria-expanded'), trigger.getAttribute('aria-controls')]).toEqual(['true', card.id])
    expect(focused()).toBe('Name')
    fireEvent.click(button('Save'))
    expect([screen.queryByRole('dialog'), document.activeElement]).toEqual([null, trigger])
    fireEvent.click(trigger)
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect([screen.queryByRole('dialog'), document.activeElement]).toEqual([null, trigger])
  })

  it('a second press on the trigger closes it; so do a press outside and focus moving away, which keep focus there', () => {
    render(
      <>
        {form}
        <button type="button">Next</button>
      </>,
    )
    const isOpen = () => !!screen.queryByRole('dialog')
    fireEvent.click(button('Open'))
    fireEvent.pointerDown(button('Open'))
    fireEvent.click(button('Open'))
    expect(isOpen()).toBe(false)
    fireEvent.click(button('Open'))
    fireEvent.pointerDown(screen.getByRole('dialog'))
    expect(isOpen()).toBe(true)
    fireEvent.pointerDown(document.body)
    expect(isOpen()).toBe(false)
    fireEvent.click(button('Open'))
    act(() => button('Next').focus())
    expect([isOpen(), focused()]).toEqual([false, 'Next'])
  })

  it('Esc closes the innermost layer first', () => {
    render(
      <Popover title="Sort" trigger={<Button>Open</Button>}>
        <Select label="By" defaultValue="a" options={[{ value: 'a', label: 'Name' }]} />
      </Popover>,
    )
    fireEvent.click(button('Open'))
    fireEvent.click(button(/By/))
    expect(screen.getByRole('listbox')).toBeTruthy()
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect([screen.queryByRole('listbox'), !!screen.queryByRole('dialog')]).toEqual([null, true])
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it('Esc in a modal opened from the popover is the modal’s own', () => {
    render(
      <Popover title="Sort" trigger={<Button>Open</Button>}>
        <Drawer open onClose={() => {}} title="More">
          <button type="button">In it</button>
        </Drawer>
      </Popover>,
    )
    fireEvent.click(button('Open'))
    fireEvent.keyDown(screen.getByText('In it'), { key: 'Escape' })
    expect(screen.getByText('Sort')).toBeTruthy()
  })

  it('controlled: the parent decides; the trigger keeps its own onClick, and can stop the popover', () => {
    const onOpenChange = vi.fn()
    const own = vi.fn()
    const { rerender } = render(
      <Popover open={false} onOpenChange={onOpenChange} trigger={<Button onClick={own}>Open</Button>}>
        Text
      </Popover>,
    )
    fireEvent.click(button('Open'))
    expect([own.mock.calls.length, onOpenChange.mock.calls, screen.queryByRole('dialog')]).toEqual([1, [[true]], null])
    rerender(
      <Popover open onOpenChange={onOpenChange} trigger={<Button onClick={(e) => e.preventDefault()}>Open</Button>}>
        Text
      </Popover>,
    )
    // nothing in it takes focus: the card itself does; it is named by the trigger
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'Open' }))
    fireEvent.click(button('Open'))
    expect(onOpenChange).toHaveBeenCalledTimes(1)
  })
})

describe('MenuButton', () => {
  const pick = vi.fn()
  const items = [{ label: 'Rename', onClick: pick }, { divider: true as const }, { label: 'Delete' }]
  beforeEach(() => pick.mockClear())
  const setup = () => {
    render(<MenuButton items={items} trigger={<IconButton icon="settings" title="Actions" />} />)
    return button('Actions')
  }

  it('leaves modified arrow keys and input method composition to the host', () => {
    const trigger = setup()
    for (const key of ['ArrowDown', 'ArrowUp']) {
      for (const modifier of ['altKey', 'ctrlKey', 'metaKey', 'isComposing']) {
        expect(fireEvent.keyDown(trigger, { key, [modifier]: true })).toBe(true)
        expect(screen.queryByRole('menu')).toBeNull()
      }
    }
  })

  it('a press and ↓ open it on the first item, ↑ on the last; Esc returns to the button', () => {
    const trigger = setup()
    fireEvent.click(trigger)
    expect([screen.getByRole('menu', { name: 'Actions' }).id, focused()]).toEqual([
      trigger.getAttribute('aria-controls'),
      'Rename',
    ])
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    expect([screen.queryByRole('menu'), document.activeElement]).toEqual([null, trigger])
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    expect(focused()).toBe('Delete')
    fireEvent.keyDown(document.activeElement as Element, { key: 'Escape' })
    fireEvent.keyDown(trigger, { key: 'ArrowDown' })
    expect(focused()).toBe('Rename')
    // the arrows of the open menu are the menu's own
    fireEvent.keyDown(document.activeElement as Element, { key: 'ArrowDown' })
    expect(focused()).toBe('Delete')
  })

  it('after ↑, a press starts at the first item again', () => {
    const trigger = setup()
    fireEvent.keyDown(trigger, { key: 'ArrowUp' })
    fireEvent.click(trigger)
    fireEvent.click(trigger)
    expect(focused()).toBe('Rename')
  })

  it('picking an item runs it, closes the menu and returns to the button; Tab closes too', () => {
    const trigger = setup()
    fireEvent.click(trigger)
    fireEvent.click(screen.getByRole('menuitem', { name: 'Rename' }))
    expect([pick.mock.calls.length, screen.queryByRole('menu'), document.activeElement]).toEqual([1, null, trigger])
    fireEvent.click(trigger)
    fireEvent.keyDown(document.activeElement as Element, { key: 'Tab' })
    expect([screen.queryByRole('menu'), document.activeElement]).toEqual([null, trigger])
  })
})

describe('Drawer', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  function Page(p: { dismissible?: boolean; hideClose?: boolean }) {
    const [open, setOpen] = useState(false)
    return (
      <>
        <Button onClick={() => setOpen(true)}>Open</Button>
        <Drawer {...p} open={open} onClose={() => setOpen(false)} title="Filters" labels={{ close: '[Çļöšé]' }}>
          Text
        </Drawer>
      </>
    )
  }
  const drawer = () => screen.queryByRole('dialog', { name: 'Filters' })
  const openIt = () => {
    act(() => button('Open').focus())
    fireEvent.click(button('Open'))
  }

  it('is a modal dialog that stays until it has slid out; then focus and scrolling come back', () => {
    render(<Page />)
    expect(drawer()).toBeNull()
    openIt()
    expect([drawer()?.hasAttribute('open'), document.documentElement.style.overflow]).toEqual([true, 'hidden'])
    fireEvent.click(button('[Çļöšé]'))
    expect(drawer()?.dataset.closing).toBe('true')
    act(() => vi.advanceTimersByTime(240))
    expect([drawer(), document.documentElement.style.overflow, focused()]).toEqual([null, '', 'Open'])
  })

  it('opened again on its way out, it stays', () => {
    render(<Page />)
    openIt()
    fireEvent.click(button('[Çļöšé]'))
    fireEvent.click(button('Open'))
    act(() => vi.advanceTimersByTime(1000))
    expect([!!drawer(), drawer()?.dataset.closing]).toEqual([true, undefined])
  })

  it('Esc closes it; a press on the scrim does too, unless `dismissible` is off', () => {
    const { rerender } = render(<Page />)
    const scrim = () => {
      fireEvent.pointerDown(drawer() as Element)
      fireEvent.click(drawer() as Element)
    }
    openIt()
    fireEvent(drawer() as Element, new Event('cancel', { cancelable: true }))
    expect(drawer()?.dataset.closing).toBe('true')
    act(() => vi.advanceTimersByTime(240))
    openIt()
    fireEvent.pointerDown(screen.getByText('Text'))
    fireEvent.click(drawer() as Element)
    expect(drawer()?.dataset.closing).toBeUndefined()
    scrim()
    expect(drawer()?.dataset.closing).toBe('true')
    act(() => vi.advanceTimersByTime(240))
    rerender(<Page dismissible={false} hideClose />)
    openIt()
    scrim()
    expect([drawer()?.dataset.closing, screen.queryByRole('button', { name: '[Çļöšé]' })]).toEqual([undefined, null])
  })

  it('without a title and ✕ there is no head; aria-label names it', () => {
    render(
      <Drawer open onClose={() => {}} hideClose aria-label="Menu" side="start" footer={<Button>Go</Button>}>
        x
      </Drawer>,
    )
    const d = screen.getByRole('dialog', { name: 'Menu' })
    expect([within(d).queryByRole('heading'), d.querySelector('.vsl-drawer__head')]).toEqual([null, null])
    expect(d.querySelector('.vsl-drawer')?.getAttribute('data-side')).toBe('start')
  })

  it('with ✕ alone the head has no empty heading', () => {
    render(<Drawer open onClose={() => {}} aria-label="Menu" />)
    expect([!!button('Close'), screen.queryByRole('heading')]).toEqual([true, null])
  })
})

describe('ToastRegion', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => void vi.useRealTimers())
  const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
  const titles = () => screen.queryAllByRole('group').map((e) => e.getAttribute('aria-label'))

  it('shows the queue, closes toasts on time and lets the next one in', () => {
    const toaster = createToaster({ max: 1 })
    render(<ToastRegion toaster={toaster} />)
    act(() => {
      toaster.show({ title: 'First', duration: 2 })
      toaster.show({ title: 'Second', tone: 'crit' })
    })
    expect(titles()).toEqual(['First'])
    wait(2000)
    wait(TOAST_EXIT_MS)
    expect(titles()).toEqual(['Second'])
    wait(60_000)
    expect(titles()).toEqual(['Second'])
  })

  it('announces each message once, from live regions that were there before it', () => {
    const toaster = createToaster()
    const { container } = render(<ToastRegion toaster={toaster} />)
    const live = [...container.querySelectorAll('[aria-live]')]
    const said = () => live.map((e) => e.textContent)
    expect(said()).toEqual(['', ''])
    act(() => {
      toaster.show({ id: 'a', title: 'Saving', text: 'Two files' })
      toaster.show({ title: 'Offline', tone: 'crit' })
    })
    expect(said()).toEqual(['Saving. Two files', 'Offline'])
    wait(1000)
    expect(said()).toEqual(['', ''])
    act(() => void toaster.show({ id: 'a', title: 'Saved' }))
    expect(said()).toEqual(['Saved', ''])
    // the toasts are no live regions themselves, or each would be read twice
    expect(container.querySelectorAll('[role="status"], [role="alert"]')).toHaveLength(0)
  })

  it('a replaced toast starts its countdown over', () => {
    const toaster = createToaster()
    render(<ToastRegion toaster={toaster} />)
    act(() => void toaster.show({ id: 'a', title: 'One', duration: 3 }))
    wait(2000)
    act(() => void toaster.show({ id: 'a', title: 'Two', duration: 3 }))
    wait(2000)
    expect(titles()).toEqual(['Two'])
    wait(1000 + TOAST_EXIT_MS)
    expect(titles()).toEqual([])
  })

  it('the action runs and closes the toast', () => {
    const undo = vi.fn()
    const toaster = createToaster()
    render(<ToastRegion toaster={toaster} labels={{ close: '[Çļöšé]' }} />)
    act(() => void toaster.show({ title: 'Deleted', action: { label: 'Undo', onClick: undo } }))
    expect(button('[Çļöšé]')).toBeTruthy()
    fireEvent.click(button('Undo'))
    wait(TOAST_EXIT_MS)
    expect([undo.mock.calls.length, titles()]).toEqual([1, []])
  })

  it('an action that shows the next toast under the same id does not close that one', () => {
    const toaster = createToaster()
    const retry = () => void toaster.show({ id: 'a', title: 'Sending', duration: null })
    render(<ToastRegion toaster={toaster} />)
    act(() => void toaster.show({ id: 'a', title: 'Failed', tone: 'crit', action: { label: 'Retry', onClick: retry } }))
    fireEvent.click(button('Retry'))
    wait(1000)
    expect(titles()).toEqual(['Sending'])
  })

  it('stands in the topmost dialog while one is open, the same toast, and goes back when it closes', () => {
    const toaster = createToaster()
    const ui = (dialog: boolean, drawer: boolean) => (
      <>
        <main>
          <ToastRegion toaster={toaster} />
        </main>
        {dialog && (
          <Dialog open title="Rename">
            <Drawer open={drawer} onClose={() => {}} title="More" />
          </Dialog>
        )}
      </>
    )
    const { rerender, unmount } = render(ui(false, false))
    act(() => void toaster.show({ title: 'Saved', duration: null }))
    const toast = screen.getByRole('group', { name: 'Saved' })
    const inside = () => (toast.closest('dialog, main') as HTMLElement).textContent
    const standsIn = () => toast.closest('dialog')?.getAttribute('aria-label') ?? toast.closest('dialog, main')?.tagName
    expect(standsIn()).toBe('MAIN')
    rerender(ui(true, false))
    expect(inside()).toContain('Rename')
    rerender(ui(true, true))
    expect(inside()).not.toContain('Rename')
    rerender(ui(true, false))
    rerender(ui(false, false))
    expect([standsIn(), screen.getByRole('group', { name: 'Saved' })]).toEqual(['MAIN', toast])
    fireEvent.click(within(toast).getByRole('button'))
    wait(TOAST_EXIT_MS)
    expect(toaster.get()).toEqual([])
    unmount()
  })

  it('focus that has moved to the page while a toast was leaving stays there', () => {
    const toaster = createToaster()
    render(
      <>
        <button type="button">Page</button>
        <ToastRegion toaster={toaster} />
      </>,
    )
    act(() => {
      toaster.show({ title: 'A', duration: null })
      toaster.show({ title: 'B', duration: null })
    })
    const first = screen.getAllByRole('button', { name: 'Dismiss' })[0]
    act(() => first?.focus())
    fireEvent.click(first as Element)
    act(() => first?.blur())
    act(() => button('Page').focus())
    wait(TOAST_EXIT_MS)
    expect(focused()).toBe('Page')
  })

  it('the hotkey goes to the toasts and back; closing goes to the next toast, then back to the page', () => {
    const toaster = createToaster()
    const key = () => fireEvent.keyDown(document.activeElement ?? document.body, { key: 'F8' })
    render(
      <>
        <button type="button">Page</button>
        <ToastRegion toaster={toaster} aria-label="Toasts" />
      </>,
    )
    act(() => button('Page').focus())
    key()
    expect(focused()).toBe('Page')
    act(() => {
      toaster.show({ title: 'A', duration: null })
      toaster.show({ title: 'B', duration: null })
    })
    key()
    expect(focused()).toBe('Toasts')
    key()
    expect(focused()).toBe('Page')
    key()
    const dismiss = (name: string) => within(screen.getByRole('group', { name })).getByRole('button')
    act(() => dismiss('A').focus())
    fireEvent.click(dismiss('A'))
    wait(TOAST_EXIT_MS)
    expect(document.activeElement).toBe(dismiss('B'))
    fireEvent.click(dismiss('B'))
    wait(TOAST_EXIT_MS)
    expect(focused()).toBe('Page')
  })
})
