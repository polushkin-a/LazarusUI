// Behaviour that broke once: each test holds a bug that was fixed.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { Animated, Keyboard, PanResponder, type PanResponderCallbacks, Platform, Text } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Breadcrumbs } from './breadcrumbs'
import { Button, Fab, IconButton } from './buttons'
import { IconGrid } from './icongrid'
import { Card } from './card'
import { Chip } from './chip'
import { Combobox } from './combobox'
import { ContextMenu } from './contextmenu'
import { DatePicker } from './datepicker'
import { Dialog } from './dialog'
import { Drawer } from './drawer'
import { DropArea } from './files'
import { FloatingTabBar } from './floatbar'
import { ScrollableTabs } from './groups'
import * as motion from './motion'
import { Badge } from './feedback'
import { Stepper } from './stepper'
import { getTheme } from '@unspoken/vessel-ui-core'
import { UndoBar } from '../components/UndoBar'
import { HueSlider } from './hueSlider'
import { NumberField } from './numberfield'
import { Popover } from './popover'
import { SecretField } from './secret'
import { ShortcutRecorder } from './shortcut'
import { ListRow } from './surfaces'
import { Tooltip } from './tooltip'
import { TreeSelect } from './tree'
import { VesselProvider } from '../theme/VesselProvider'

const os = Platform.OS
const on = (name: string) => {
  ;(Platform as { OS: string }).OS = name
}
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  on(os)
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms))
const button = (name: string) => screen.getByRole('button', { name })
const names = () => screen.queryAllByRole('button').map((b) => b.getAttribute('aria-label') ?? b.textContent)

describe('buttons and rows', () => {
  it('a busy button keeps no icon beside the spinner', () => {
    const { container, rerender } = render(<Button iconEnd="arrow_forward">Go</Button>)
    expect(container.querySelectorAll('svg')).toHaveLength(1)
    rerender(
      <Button iconEnd="arrow_forward" loading>
        Go
      </Button>,
    )
    expect(container.querySelectorAll('svg')).toHaveLength(0)
  })

  it('an icon size of yours stays as it is under a scale; the default grows', () => {
    const size = (own?: number) => {
      const { container, unmount } = render(
        <VesselProvider palette="palenight" scheme="dark" scale={2}>
          <IconButton icon="add" title="Add" iconSize={own} />
        </VesselProvider>,
      )
      const w = container.querySelector('svg')?.getAttribute('width')
      unmount()
      return Number.parseFloat(w ?? '')
    }
    expect([size(20), size()]).toEqual([20, 36])
  })

  it('a card that is only named is a group; one that is pressed names its button', () => {
    const { rerender } = render(<Card aria-label="Storage">12 GB</Card>)
    expect(screen.getByRole('group', { name: 'Storage' })).toBeTruthy()
    rerender(
      <Card aria-label="Storage" onClick={() => {}}>
        12 GB
      </Card>,
    )
    expect([screen.queryByRole('group'), !!button('Storage')]).toEqual([null, true])
  })

  it('a control in a row that is pressed is no part of the row’s own button', () => {
    const [row, more] = [vi.fn(), vi.fn()]
    render(
      <ListRow
        title="Backup"
        sub="Daily"
        value="3"
        onClick={row}
        right={<IconButton icon="add" title="More" onClick={more} />}
      />,
    )
    const main = button('Backup, Daily, 3')
    expect(main.contains(button('More'))).toBe(false)
    fireEvent.click(button('More'))
    expect([row.mock.calls.length, more.mock.calls.length]).toEqual([0, 1])
    fireEvent.click(main)
    expect(row).toHaveBeenCalledTimes(1)
    // read once: by the button
    expect(screen.getByText('Backup').closest('[aria-hidden="true"]')).not.toBeNull()
  })

  it('a badge at the end of a row passes a press on to it, a disabled row takes none', () => {
    const onClick = vi.fn()
    const row = (disabled?: boolean) => (
      <ListRow title="Mail" onClick={onClick} disabled={disabled} right={<Badge>New</Badge>} />
    )
    const { rerender } = render(row())
    const press = () => {
      fireEvent.mouseDown(screen.getByText('New'), { button: 0, buttons: 1 })
      fireEvent.mouseUp(screen.getByText('New'), { button: 0 })
    }
    press()
    expect(onClick).toHaveBeenCalledTimes(1)
    rerender(row(true))
    press()
    expect(onClick).toHaveBeenCalledTimes(1)
  })

  it('a stepper turned off while a number is typed stops the typing for good', () => {
    const { rerender } = render(<Stepper value={5} />)
    fireEvent.click(screen.getByText('5'))
    expect(screen.queryByRole('textbox')).not.toBeNull()
    rerender(<Stepper value={5} disabled />)
    expect(screen.queryByRole('textbox')).toBeNull()
    rerender(<Stepper value={5} />)
    expect(screen.queryByRole('textbox')).toBeNull()
  })

  it('a chip that only acts is a button, not a switch', () => {
    on('ios')
    const { rerender } = render(<Chip label="Add" onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'Add' })).toBeTruthy()
    rerender(<Chip label="Add" selected onSelectedChange={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Add' })).toBeNull()
  })
})

describe('nothing that does nothing', () => {
  it('Breadcrumbs: a back square and crumbs to press only with their handlers', () => {
    const { rerender } = render(<Breadcrumbs path={['A', 'B']} />)
    expect([names(), screen.queryAllByRole('link')]).toEqual([[], []])
    rerender(<Breadcrumbs path={['A', 'B']} onBack={() => {}} onNavigate={() => {}} />)
    expect([names(), screen.getAllByRole('link').map((l) => l.textContent)]).toEqual([['Back'], ['A']])
  })

  it('Dialog: with one of onClose and onConfirm there is one button, which calls it', () => {
    const [close, confirm] = [vi.fn(), vi.fn()]
    const { rerender } = render(<Dialog open inline title="Done" onClose={close} />)
    expect(names()).toEqual(['OK'])
    fireEvent.click(button('OK'))
    rerender(<Dialog open inline title="Done" onConfirm={confirm} />)
    expect(names()).toEqual(['OK'])
    fireEvent.click(button('OK'))
    expect([close.mock.calls.length, confirm.mock.calls.length]).toEqual([1, 1])
    rerender(<Dialog open inline title="Done" onClose={close} onConfirm={confirm} />)
    expect(names()).toEqual(['Cancel', 'OK'])
  })

  it('TreeSelect: ticking an empty section changes nothing', () => {
    const onChange = vi.fn()
    const { container } = render(
      <TreeSelect sections={[{ id: 's', name: 'Empty', icon: 'folder', rows: [] }]} onChange={onChange} />,
    )
    const box = container.querySelectorAll('[tabindex="0"]')[1] as HTMLElement
    fireEvent.click(box)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('DropArea: busy with an upload, it opens no picker', () => {
    const pick = vi.fn()
    const { rerender } = render(<DropArea title="Files" state="uploading" onClick={pick} />)
    fireEvent.click(button('Files'))
    expect(pick).not.toHaveBeenCalled()
    rerender(<DropArea title="Files" onClick={pick} />)
    fireEvent.click(button('Files'))
    expect(pick).toHaveBeenCalledTimes(1)
  })
})

describe('layers', () => {
  it('a popup that opens over a keyboard already up keeps above it', () => {
    const page = document.documentElement
    vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(page, 'clientHeight', 'get').mockReturnValue(700)
    act(() => void window.dispatchEvent(new Event('resize')))
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 300, 80, 40))
    const top = (screenY?: number) => {
      ;(Keyboard as { metrics?: () => unknown }).metrics = () => screenY && { screenY }
      const { unmount } = render(
        <Popover trigger={<Button>Open</Button>} open>
          Text
        </Popover>,
      )
      wait(50)
      let e = screen.getByText('Text') as HTMLElement
      while (e.style.position !== 'absolute') e = e.parentElement as HTMLElement
      layout(e, 200, 100)
      const at = Number.parseFloat(e.style.top)
      unmount()
      return at
    }
    expect([top(), top(400)]).toEqual([346, 194]) // under the button, and over it
  })

  it('Tooltip: a pointer that only passes by brings nothing up', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 300, 80, 40))
    render(
      <Tooltip label="Hint">
        <Text>Trigger</Text>
      </Tooltip>,
    )
    const area = screen.getByText('Trigger').parentElement as HTMLElement
    const hover = (type: string) => fireEvent(area, new PointerEvent(type, { bubbles: true, pointerType: 'mouse' }))
    hover('pointerenter')
    wait(200)
    expect(screen.queryByText('Hint')).toBeNull()
    hover('pointerleave')
    wait(500)
    expect(screen.queryByText('Hint')).toBeNull()
    hover('pointerenter')
    wait(350)
    wait(50)
    expect(screen.queryByText('Hint')).not.toBeNull()
  })

  it('Drawer: closed by its parent in the middle of a drag, it goes: the finger has no more say', () => {
    const made = vi.spyOn(PanResponder, 'create')
    const drawer = (open: boolean) => (
      <Drawer open={open} onClose={() => {}} title="Panel">
        Text
      </Drawer>
    )
    // On a phone the way out takes a while: here it has begun and not ended.
    vi.spyOn(Animated, 'timing').mockReturnValue({ start: () => {}, stop: () => {} } as never)
    const { rerender } = render(drawer(true))
    const pan = made.mock.calls[0]?.[0] as Required<PanResponderCallbacks>
    const [set, spring] = [vi.spyOn(Animated.Value.prototype, 'setValue'), vi.spyOn(Animated, 'spring')]
    const drag = () => {
      const g = { dx: 20, dy: 0, vx: 0, vy: 0 } as never
      pan.onPanResponderMove({} as never, g)
      pan.onPanResponderRelease({} as never, g)
      pan.onPanResponderTerminate({} as never, g)
      return [set.mock.calls.length > 0, spring.mock.calls.length]
    }
    expect(drag()).toEqual([true, 2])
    rerender(drawer(false))
    set.mockClear()
    spring.mockClear()
    expect(drag()).toEqual([false, 0])
  })

  it('ContextMenu: after a hold, a later touch on something else in it is not taken over', () => {
    const { container } = render(
      <ContextMenu items={[{ label: 'Copy' }]}>
        <Text>Area</Text>
      </ContextMenu>,
    )
    const area = container.firstElementChild as HTMLElement
    const touch = (type: string) => {
      const t = { identifier: 1, target: area, pageX: 5, pageY: 5, clientX: 5, clientY: 5 }
      fireEvent(area, Object.assign(new Event(type, { bubbles: true }), { touches: [t], changedTouches: [t] }))
    }
    const key = Object.keys(area).find((k) => k.startsWith('__reactProps')) as string
    expect(key).toBeTruthy()
    touch('touchstart')
    wait(600)
    expect(screen.queryByText('Copy')).not.toBeNull()
    touch('touchend')
    expect(holds(area)).toBe(false)
  })
})

/** Whether the area would take a touch that moves: what react-native-web asks it. */
function holds(area: HTMLElement): boolean {
  let fiber = (area as unknown as Record<string, { memoizedProps: Record<string, unknown>; return: unknown } | null>)[
    Object.keys(area).find((k) => k.startsWith('__reactFiber')) as string
  ] as { memoizedProps: Record<string, unknown>; return: unknown } | null
  while (fiber && !fiber.memoizedProps?.onMoveShouldSetResponderCapture) fiber = fiber.return as typeof fiber
  return !!(fiber?.memoizedProps.onMoveShouldSetResponderCapture as (() => boolean) | undefined)?.()
}

describe('fields', () => {
  it('SecretField: Edit puts the caret in, leaving hides the secret again', () => {
    render(<SecretField label="Key" defaultValue="abcdefghijklmnop" />)
    fireEvent.click(button('Edit'))
    const input = () => screen.getByLabelText('Key') as HTMLInputElement
    expect([document.activeElement === input(), input().type]).toEqual([true, 'password'])
    // the eye takes no focus from the input
    expect(fireEvent.mouseDown(button('Show'))).toBe(false)
    fireEvent.click(button('Show'))
    expect(input().type).toBe('text')
    // by the keyboard the focus moves to it, and stays in the field
    act(() => button('Hide').focus())
    expect(button('Hide')).toBeTruthy()
    act(() => button('Hide').blur())
    fireEvent.click(button('Edit'))
    expect(input().type).toBe('password')
  })

  it('every field can be named without a label', () => {
    render(
      <>
        <NumberField aria-label="Number" />
        <SecretField aria-label="Secret" />
        <Combobox aria-label="Pick" options={[]} />
        <DatePicker aria-label="Day" />
      </>,
    )
    const fields = ['Number', 'Secret', 'Pick', 'Day'].map((n) => screen.getByLabelText(n).tagName)
    expect(fields).toEqual(['INPUT', 'INPUT', 'INPUT', 'INPUT'])
  })

  it('ShortcutRecorder: Esc cancels, Tab leaves, neither is recorded; off, it hears nothing', () => {
    const onChange = vi.fn()
    const { rerender } = render(<ShortcutRecorder onChange={onChange} />)
    const arm = () => fireEvent.click(button('Record'))
    const listening = () => screen.queryByRole('button', { name: 'Cancel' }) !== null
    arm()
    expect(listening()).toBe(true)
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(listening()).toBe(false)
    arm()
    expect(fireEvent.keyDown(document.body, { key: 'Tab' })).toBe(true) // the focus moves on
    expect(listening()).toBe(false)
    arm()
    rerender(<ShortcutRecorder onChange={onChange} disabled />)
    fireEvent.keyDown(document.body, { key: 'a' })
    expect(onChange).not.toHaveBeenCalled()
    rerender(<ShortcutRecorder onChange={onChange} />)
    expect(listening()).toBe(false)
    arm()
    fireEvent.keyDown(document.body, { key: 'Escape', ctrlKey: true })
    expect(onChange).toHaveBeenCalledWith(['Ctrl', 'ESCAPE'])
  })

  it('HueSlider: without a label the value stands at its end, as on a Slider', () => {
    const { rerender } = render(<HueSlider value={120} />)
    expect(screen.queryAllByText('120°')).toHaveLength(1)
    rerender(<HueSlider value={120} label="Hue" />)
    expect(screen.queryAllByText('120°')).toHaveLength(1)
    rerender(<HueSlider value={120} readout={false} />)
    expect(screen.queryAllByText('120°')).toHaveLength(0)
  })
})

it('ScrollableTabs: the chosen tab stands clear of the arrow', () => {
  const options = ['a', 'b', 'c', 'd'].map((value) => ({ value, label: value }))
  const { container } = render(<ScrollableTabs options={options} value="c" />)
  const scroll = (container.querySelector('[role="tablist"]') as HTMLElement).firstElementChild as HTMLElement
  const to = vi.fn()
  scroll.scrollTo = to as never
  layout(scroll, 200, 38)
  layout(scroll.firstElementChild as HTMLElement, 400, 38)
  const tab = screen.getByRole('tab', { name: 'c' })
  ;(tab as unknown as { __reactLayoutHandler: (e: unknown) => void }).__reactLayoutHandler({
    nativeEvent: { layout: { x: 200, y: 0, width: 100, height: 32, left: 200, top: 0 } },
  })
  expect(to.mock.lastCall?.[0]).toMatchObject({ x: 140 }) // 200 + 100 + 40 − 200
})

it('FloatingTabBar: opens in its place, and springs only to a change', () => {
  const spring = vi.spyOn(motion, 'springTo')
  const options = ['a', 'b'].map((value) => ({ value, label: value, icon: 'home' as const }))
  const { rerender } = render(<FloatingTabBar options={options} value="a" />)
  for (const o of options) layout(screen.getAllByText(o.value)[0] as HTMLElement, 40, 18)
  expect(spring.mock.calls.every((c) => c[3])).toBe(true) // still: set, not sprung
  spring.mockClear()
  rerender(<FloatingTabBar options={options} value="b" />)
  expect(spring.mock.calls.some((c) => !c[3])).toBe(true)
})

it('UndoBar: grows with the scale and says what happened', () => {
  const t = { ...getTheme('palenight', 'dark'), scale: 2 }
  render(<UndoBar t={t} label="Clock removed" onUndo={() => {}} />)
  const bar = screen.getByRole('status')
  expect([getComputedStyle(bar).minHeight, bar.getAttribute('aria-live')]).toEqual(['96px', 'polite'])
  expect(bar.querySelector('svg')?.getAttribute('width')).toBe('36')
})

it('what the web can set is set here too: a separator, the characters left to see, the size of a glyph', () => {
  render(<Breadcrumbs path={['A', 'B', 'C']} separator="›" />)
  expect(screen.getAllByText('›')).toHaveLength(2)
  render(<SecretField defaultValue="abcdefghijklmnopqrstuvwxyz" visibleChars={6} />)
  expect(screen.getByText(/^abcdef[^g]/)).toBeTruthy()
  const { container } = render(
    <>
      <Button icon="add" iconSize={30}>
        Go
      </Button>
      <Fab iconSize={30} title="Add" />
      <IconGrid icons={['add']} iconSize={30} />
    </>,
  )
  for (const e of container.querySelectorAll('[role="radiogroup"] > div')) layout(e as HTMLElement, 300, 50)
  const sizes = [...container.querySelectorAll('svg')].map((s) => s.getAttribute('width'))
  expect(sizes).toEqual(['30', '30', '30'])
})
