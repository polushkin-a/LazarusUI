// Popover, MenuButton, Drawer, ToastRegion.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { createRef } from 'react'
import {
  AccessibilityInfo,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Text,
  View,
  type ViewInstance,
} from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createToaster } from '@unspoken/vessel-ui-core'
import { TOAST_EXIT_MS } from '@unspoken/vessel-ui-core/internal'
import { layout } from '../../vite/layout'
import { Button, IconButton } from './buttons'
import { Drawer } from './drawer'
import { Dialog } from './dialog'
import { MenuButton, Popover } from './popover'
import { ToastRegion } from './toastregion'

const button = (name: string) => screen.getByRole('button', { name })
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('Popover and MenuButton', () => {
  // happy-dom lays nothing out: its page is 0 × 0.
  const page = document.documentElement
  beforeEach(() => {
    vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(page, 'clientHeight', 'get').mockReturnValue(700)
    act(() => void window.dispatchEvent(new Event('resize')))
  })
  /** Where the trigger is on the screen. */
  const anchorAt = (x: number, y: number) =>
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, 80, 40))
  const near = (text: string) => {
    let e = screen.getByText(text) as HTMLElement
    while (e.style.position !== 'absolute') e = e.parentElement as HTMLElement
    return e
  }

  it('opens next to its trigger once it knows its size, and flips at the bottom of the screen', () => {
    anchorAt(20, 640)
    render(
      <Popover title="Reminder" width={222} style={{ padding: 4 }} trigger={<Button>Open</Button>}>
        Text
      </Popover>,
    )
    expect(button('Open').getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(button('Open'))
    wait(50)
    const card = near('Text')
    expect(card.style.opacity).toBe('0')
    layout(card, 200, 100)
    expect([card.style.opacity, card.style.left, card.style.top]).toEqual(['1', '20px', '534px'])
    // the layout props go on the card
    expect(screen.getByRole('group', { name: 'Reminder' }).style.width).toBe('222px')
  })

  it('ref and testID lead to the panel they open', () => {
    anchorAt(20, 20)
    const [card, menu] = [createRef<ViewInstance>(), createRef<ViewInstance>()]
    render(
      <>
        <Popover defaultOpen ref={card} testID="card" title="Card" trigger={<Button>1</Button>}>
          Text
        </Popover>
        <MenuButton defaultOpen ref={menu} testID="menu" items={[{ label: 'x' }]} trigger={<Button>2</Button>} />
      </>,
    )
    wait(50)
    expect(card.current).toBeTruthy()
    expect(screen.getByTestId('card')).toBe(card.current)
    expect(screen.getByRole('menu', { hidden: true })).toBe(menu.current)
    expect(screen.getByTestId('menu')).toBe(menu.current)
  })

  it('`close`, a press outside and Esc close it', () => {
    anchorAt(20, 20)
    const onOpenChange = vi.fn()
    render(
      <Popover onOpenChange={onOpenChange} trigger={<Button>Open</Button>}>
        {(close) => <Button onClick={close}>Done</Button>}
      </Popover>,
    )
    const openIt = () => {
      fireEvent.click(button('Open'))
      wait(50)
    }
    openIt()
    fireEvent.click(button('Done'))
    openIt()
    fireEvent.click(document.querySelector('[aria-modal] [tabindex="-1"]') as Element)
    openIt()
    // react-native-web listens for Esc once the modal has faded in
    const fading = document.querySelector('[aria-modal]')?.parentElement?.parentElement as Element
    fireEvent.animationEnd(fading)
    fireEvent.keyUp(document, { key: 'Escape' })
    expect(onOpenChange.mock.calls.flat()).toEqual([true, false, true, false, true, false])
    wait(1000)
    expect(screen.queryByText('Done')).toBeNull()
  })

  it('picking an item runs it and closes the menu; the trigger keeps its own onClick', () => {
    anchorAt(20, 20)
    const pick = vi.fn()
    const own = vi.fn()
    render(
      <MenuButton
        items={[{ label: 'Rename', onClick: pick }]}
        trigger={<IconButton icon="settings" title="Actions" onClick={own} />}
      />,
    )
    fireEvent.click(button('Actions'))
    wait(50)
    fireEvent.click(screen.getByRole('menuitem'))
    wait(1000)
    expect([own.mock.calls.length, pick.mock.calls.length, screen.queryByRole('menu')]).toEqual([1, 1, null])
  })
})

describe('Drawer', () => {
  const panel = () => screen.queryByRole('group', { name: 'Filters' }) as HTMLElement
  const moved = () => panel().style.transform
  const bgOf = (el: HTMLElement) => getComputedStyle(el).backgroundColor

  it('comes from its edge, stays until it has slid out, then goes', () => {
    // Under a test runner Animated jumps to its end; here the test says when the way out has ended.
    const ends: (() => void)[] = []
    const real = Animated.timing
    vi.spyOn(Animated, 'timing').mockImplementation((v, c) => ({
      ...real(v, c),
      start: (done) => void ends.push(() => done?.({ finished: true })),
      stop: () => {},
    }))
    const springs = vi
      .spyOn(Animated, 'spring')
      .mockReturnValue({ start: () => {}, stop: () => {}, reset: () => {} } as unknown as Animated.CompositeAnimation)
    const at = (open: boolean, side: 'start' | 'end' | 'bottom' = 'end') => (
      <Drawer open={open} side={side} onClose={() => {}} title="Filters">
        Text
      </Drawer>
    )
    const { rerender } = render(at(false))
    expect(panel()).toBeNull()
    rerender(at(true, 'start'))
    expect(moved()).toBe('translateX(-360px)')
    rerender(at(true))
    expect(moved()).toBe('translateX(360px)')
    // In on the slow spring, out on a short curve; what the spring takes past the edge is filled, none at rest.
    expect(springs.mock.calls.every(([, c]) => c.stiffness === 200 && c.toValue === 1)).toBe(true)
    const tail = panel().firstElementChild as HTMLElement
    expect([tail.style.left, tail.style.width, tail.style.backgroundColor]).toEqual(['100%', '360px', bgOf(panel())])
    rerender(at(true, 'bottom'))
    expect(springs.mock.lastCall?.[1].stiffness).toBe(380)
    expect((panel().firstElementChild as HTMLElement).style.top).toBe('100%')
    rerender(at(false))
    expect(panel()).toBeTruthy()
    act(() => ends.at(-1)?.())
    expect(panel()).toBeNull()
  })

  it('✕, Esc and the scrim ask to close; without `dismissible` the scrim does not', () => {
    const onClose = vi.fn()
    const at = (dismissible: boolean) => (
      <Drawer
        open
        onClose={onClose}
        title="Filters"
        dismissible={dismissible}
        labels={{ close: '[Çļöšé]' }}
        side="bottom"
      >
        <Text>x</Text>
      </Drawer>
    )
    const { rerender } = render(at(true))
    wait(1000)
    const scrim = () => fireEvent.click(document.querySelector('[aria-modal] [tabindex="-1"]') as Element)
    fireEvent.click(button('[Çļöšé]'))
    fireEvent.keyUp(document, { key: 'Escape' })
    scrim()
    expect(onClose).toHaveBeenCalledTimes(3)
    rerender(at(false))
    scrim()
    expect(onClose).toHaveBeenCalledTimes(3)
  })
})

describe('Dialog', () => {
  it('own buttons in place of the pair; the scrim closes it unless `dismissible` is off; the content scrolls', () => {
    const onClose = vi.fn()
    const ui = (dismissible?: boolean) => (
      <Dialog
        open
        title="Sure?"
        text="It is gone for good."
        dismissible={dismissible}
        onClose={onClose}
        actions={<Button>Keep</Button>}
      >
        <Text>Row</Text>
      </Dialog>
    )
    const { rerender } = render(ui())
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Keep'])
    const card = screen.getByRole('heading', { name: 'Sure?' }).parentElement as HTMLElement
    const list = screen.getByText('Row').parentElement?.parentElement as HTMLElement
    expect([list.parentElement, getComputedStyle(list).overflowY]).toEqual([card, 'auto'])
    fireEvent.click(card)
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.click(card.parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(1)
    rerender(ui(false))
    fireEvent.click(card.parentElement as HTMLElement)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('a keyboard', () => {
  it('pushes a drawer and a dialog up: they lie in what it leaves of the screen', () => {
    vi.spyOn(KeyboardAvoidingView.prototype, 'render').mockImplementation(function (this: KeyboardAvoidingView) {
      return <View testID={`avoids by ${this.props.behavior}`}>{this.props.children}</View>
    })
    const left = () => screen.getByTestId('avoids by padding')
    const { rerender } = render(<Drawer open onClose={() => {}} title="Filters" side="bottom" />)
    const sheet = screen.getByRole('group', { name: 'Filters' })
    expect(left().contains(sheet)).toBe(true)
    // As high as its place, not as the screen.
    expect(sheet.style.maxHeight).toBe('100%')
    rerender(<Dialog open title="Rename" />)
    expect(left().contains(screen.getByText('Rename'))).toBe(true)
  })
})

describe('ToastRegion', () => {
  it('shows the queue, folds a toast away when its time is up and lets the next one in', () => {
    const toaster = createToaster({ max: 1 })
    render(<ToastRegion toaster={toaster} labels={{ close: '[Çļöšé]' }} />)
    act(() => {
      toaster.show({ title: 'First', duration: 2 })
      toaster.show({ title: 'Second', tone: 'crit' })
    })
    expect([screen.queryByText('First'), screen.queryByText('Second')]).toEqual([expect.anything(), null])
    wait(2000)
    wait(TOAST_EXIT_MS)
    expect([screen.queryByText('First'), screen.queryByText('Second')]).toEqual([null, expect.anything()])
    wait(60_000)
    fireEvent.click(button('[Çļöšé]'))
    wait(TOAST_EXIT_MS)
    expect(screen.queryByText('Second')).toBeNull()
  })

  it('the action runs and closes the toast; the stack stands on its edge', () => {
    const toaster = createToaster()
    const undo = vi.fn()
    render(
      <View testID="root">
        <ToastRegion toaster={toaster} placement="top-end" inset={30} />
      </View>,
    )
    const region = screen.getByTestId('root').firstElementChild as HTMLElement
    expect([region.style.top, region.style.right, region.style.alignItems]).toEqual(['30px', '30px', 'flex-end'])
    act(() => void toaster.show({ title: 'Deleted', action: { label: 'Undo', onClick: undo } }))
    fireEvent.click(screen.getByText('Undo'))
    wait(TOAST_EXIT_MS)
    expect([undo.mock.calls.length, region.childElementCount]).toEqual([1, 0])
  })

  it('is one live region, there from the start; the toasts in it are none', () => {
    const toaster = createToaster()
    const { container } = render(<ToastRegion toaster={toaster} />)
    const live = () =>
      [...container.querySelectorAll('[aria-live], [role="alert"]')].map((e) => e.getAttribute('aria-live'))
    expect(live()).toEqual(['polite'])
    act(() => void toaster.show({ title: 'Saved' }))
    expect(live()).toEqual(['polite'])
    act(() => void toaster.show({ title: 'Offline', tone: 'crit' }))
    expect(live()).toEqual(['assertive'])
  })

  it('while a Dialog or a Drawer is open the toasts stand over it, in the one opened last', () => {
    const toaster = createToaster()
    const App = ({ dialog, drawer }: { dialog?: boolean; drawer?: boolean }) => (
      <View testID="app">
        <Drawer open={!!drawer} onClose={() => {}} title="Filters" testID="drawer" />
        <Dialog open={!!dialog} title="Sure?" testID="dialog" />
        <ToastRegion toaster={toaster} testID="toasts" />
      </View>
    )
    const { rerender, unmount } = render(<App />)
    const window = () => {
      const toasts = screen.getByTestId('toasts')
      if (screen.getByTestId('app').contains(toasts)) return 'app'
      // Each modal is a child of <body> of its own.
      const over = (id: string) =>
        [...document.body.children].some((e) => e.contains(screen.queryByTestId(id)) && e.contains(toasts))
      return over('dialog') ? 'dialog' : over('drawer') ? 'drawer' : 'nowhere'
    }
    act(() => void toaster.show({ title: 'Saved', duration: null }))
    expect(window()).toBe('app')
    rerender(<App drawer />)
    expect(window()).toBe('drawer')
    rerender(<App drawer dialog />)
    expect(window()).toBe('dialog')
    act(() => void toaster.show({ title: 'And more', duration: null }))
    expect(screen.getByTestId('toasts').textContent).toContain('And more')
    rerender(<App drawer />)
    // happy-dom ends no animation: the dialog has faded out.
    for (const e of document.body.children) if (e.firstElementChild) fireEvent.animationEnd(e.firstElementChild)
    expect(window()).toBe('drawer')
    rerender(<App />)
    wait(1000)
    expect(window()).toBe('app')
    rerender(<App dialog />)
    unmount()
    expect(screen.queryByText('Saved')).toBeNull()
  })

  it('on iOS each message is announced once', () => {
    const os = Platform.OS
    ;(Platform as { OS: string }).OS = 'ios'
    try {
      const say = vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(() => {})
      const toaster = createToaster()
      render(<ToastRegion toaster={toaster} />)
      act(() => void toaster.show({ id: 'a', title: 'Saving', text: 'Two files' }))
      act(() => void toaster.show({ id: 'b', title: 'Other' }))
      act(() => void toaster.show({ id: 'a', title: 'Saved' }))
      expect(say.mock.calls.flat()).toEqual(['Saving. Two files', 'Other', 'Saved'])
    } finally {
      ;(Platform as { OS: string }).OS = os
    }
  })
})
