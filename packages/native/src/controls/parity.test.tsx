// What the phone's components share with those of the web, and where a phone differs: its keyboard, its UI thread.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { getTheme } from '@unspoken/vessel-ui-core'
import { Animated, Keyboard, PanResponder, type PanResponderCallbacks, Platform, Text, View } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { PageDots } from '../grid/PageDots'
import { Icon } from '../icons/Icon'
import { VesselProvider } from '../theme/VesselProvider'
import { UndoBar } from '../components/UndoBar'
import { Button, Fab } from './buttons'
import { Combobox } from './combobox'
import { DatePicker } from './datepicker'
import { DateRangePicker } from './daterangepicker'
import { TimePicker } from './timepicker'
import { Badge, Progress, Skeleton, StatusDot, WaveProgress } from './feedback'
import { Loader } from './loader'
import { PathField } from './files'
import { FloatingTabBar } from './floatbar'
import { TextArea, TextField } from './inputs'
import { NumberField } from './numberfield'
import { PageStrip } from './pages'
import { Popover } from './popover'
import { SearchBar } from './search'
import { SecretField } from './secret'
import { Select } from './select'
import { ShortcutRecorder } from './shortcut'
import { Menu } from './menu'
import { EmptyState, ListRow } from './surfaces'
import { Toast } from './toast'
import { Tooltip } from './tooltip'
import { TreeSelect } from './tree'

const t = getTheme('palenight', 'dark')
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
const style = (el: Element | null | undefined) => (el as HTMLElement).style
/** The nearest box around `el` that has the inline style `key`. */
const boxOf = (el: Element, key: string) => {
  let at = el as HTMLElement
  while (!at.style.getPropertyValue(key)) at = at.parentElement as HTMLElement
  return at.style.getPropertyValue(key)
}

describe('a phone', () => {
  it('loops of transforms, opacity and corners run on its UI thread; the outline of the loader can’t', () => {
    on('ios')
    const timing = vi.spyOn(Animated, 'timing')
    const natives = (ui: React.ReactElement) => {
      timing.mockClear()
      render(ui).unmount()
      return timing.mock.calls.map(([, c]) => c.useNativeDriver)
    }
    expect(natives(<WaveProgress t={t} />)).toEqual([true])
    expect(natives(<Skeleton t={t} />)).toEqual([true, true])
    expect(natives(<Progress t={t} />)).toEqual([true])
    expect(natives(<StatusDot t={t} pulse />)).toEqual([true, true])
    expect(natives(<Loader t={t} />)).toEqual([false, true])
    // A colour of the caller's has nothing to run, and neither has a dot that doesn't pulse.
    expect(natives(<Skeleton t={t} style={{ backgroundColor: 'red' }} />)).toEqual([])
    expect(natives(<StatusDot t={t} />)).toEqual([])
  })

  it('a popup keeps above the keyboard', () => {
    const page = document.documentElement
    vi.spyOn(page, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(page, 'clientHeight', 'get').mockReturnValue(700)
    act(() => void window.dispatchEvent(new Event('resize')))
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(20, 300, 80, 40))
    const heard: Record<string, (e: unknown) => void> = {}
    vi.spyOn(Keyboard, 'addListener').mockImplementation(((name: string, f: (e: unknown) => void) => {
      heard[name] = f
      return { remove: () => delete heard[name] }
    }) as never)
    const view = render(
      <Popover title="Note" trigger={<Button>Open</Button>}>
        Text
      </Popover>,
    )
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    act(() => vi.advanceTimersByTime(50))
    let card = screen.getByText('Text') as HTMLElement
    while (card.style.position !== 'absolute') card = card.parentElement as HTMLElement
    layout(card, 200, 200)
    expect(card.style.top).toBe('346px')
    // No room is left under the button: over it.
    act(() => heard.keyboardDidShow?.({ endCoordinates: { screenY: 420 } }))
    expect(card.style.top).toBe('94px')
    // The keyboard is over the button itself: right above the keyboard.
    act(() => heard.keyboardDidChangeFrame?.({ endCoordinates: { screenY: 260 } }))
    expect(card.style.top).toBe('52px')
    act(() => heard.keyboardDidHide?.({}))
    expect(card.style.top).toBe('346px')
    view.unmount()
    expect(Object.keys(heard)).toEqual([])
  })

  it('has no keys to record: a shortcut is shown and cleared', () => {
    on('ios')
    const onChange = vi.fn()
    const { container } = render(<ShortcutRecorder t={t} defaultCombo={['Ctrl', 'K']} onChange={onChange} />)
    const buttons = () => [...container.querySelectorAll('[aria-label]')].map((b) => b.getAttribute('aria-label'))
    expect(container.textContent).toContain('Ctrl')
    expect(buttons()).toEqual(['Ctrl+K', 'Clear'])
    fireEvent.click(container.querySelector('[aria-label="Clear"]') as Element)
    expect(onChange.mock.calls).toEqual([[[]]])
    expect(container.textContent).not.toContain('Ctrl')
    fireEvent.click(container.querySelector('[aria-label="Record"]') as Element)
    expect(container.textContent).not.toContain('Listening')
  })

  it('an icon takes the text colour of its theme', () => {
    const { container } = render(
      <VesselProvider theme={t}>
        <Icon name="check" />
      </VesselProvider>,
    )
    expect(container.innerHTML).toContain(t.on)
    expect(container.innerHTML).not.toContain('currentColor')
  })
})

describe('own state', () => {
  it('a floating tab bar, page dots, a page strip', () => {
    const onChange = vi.fn()
    render(
      <>
        <FloatingTabBar
          t={t}
          options={['Home', 'Files'].map((label) => ({ value: label, label, icon: 'home' }))}
          onChange={onChange}
        />
        <PageDots t={t} count={3} />
        <PageStrip t={t} count={2} defaultPage={1} labels={{ page: (n) => `Card ${n}` }} />
      </>,
    )
    const current = () => screen.getAllByRole('button').findIndex((b) => b.getAttribute('aria-current'))
    expect(screen.getAllByRole('tab').map((x) => x.getAttribute('aria-selected'))).toEqual(['true', 'false'])
    fireEvent.click(screen.getByRole('tab', { name: 'Files' }))
    expect(screen.getAllByRole('tab').map((x) => x.getAttribute('aria-selected'))).toEqual(['false', 'true'])
    expect(onChange.mock.calls).toEqual([['Files']])
    expect(current()).toBe(0)
    fireEvent.click(screen.getByRole('button', { name: 'Page 3' }))
    expect(current()).toBe(2)
    fireEvent.click(screen.getByRole('button', { name: 'Card 1' }))
    expect(screen.getByRole('button', { name: 'Card 1' }).getAttribute('aria-current')).toBe('page')
  })
})

describe('PageStrip', () => {
  const strip = (props: object) => {
    const make = vi.spyOn(PanResponder, 'create')
    const onMove = vi.fn()
    const { container } = render(<PageStrip t={t} count={4} movable={3} onMove={onMove} {...props} />)
    const cards = [...(container.firstElementChild as Element).children] as (Element & {
      __reactLayoutHandler?: (e: unknown) => void
    })[]
    // two rows of two
    act(() => {
      cards.forEach((c, i) => {
        const at = { x: (i % 2) * 40, y: Math.floor(i / 2) * 58, width: 34, height: 52 }
        c.__reactLayoutHandler?.({ nativeEvent: { layout: at } })
      })
    })
    const pan = (i: number) => make.mock.calls[i]?.[0] as Required<PanResponderCallbacks>
    return {
      onMove,
      pan,
      make,
      order: () => [...container.querySelectorAll('[role="button"]')].map((b) => b.textContent),
    }
  }
  const g = (dx: number, dy: number) => ({ dx, dy }) as never
  const e = {} as never

  it('a card goes to the nearest place, in any row; an empty page stays where it is', () => {
    const { onMove, pan, make, order } = strip({})
    expect(make).toHaveBeenCalledTimes(3) // the 4th doesn't move
    expect(pan(0).onMoveShouldSetPanResponderCapture(e, g(2, 2))).toBe(false)
    expect(pan(0).onMoveShouldSetPanResponderCapture(e, g(0, 9))).toBe(true)
    act(() => pan(0).onPanResponderGrant(e, g(0, 9)))
    act(() => void pan(0).onPanResponderMove(e, g(3, 50)))
    expect(order()).toEqual(['2', '3', '1', '4'])
    act(() => pan(0).onPanResponderRelease(e, g(3, 50)))
    expect(onMove.mock.calls).toEqual([[0, 2]])
    // taken away from it: nothing moves
    act(() => pan(1).onPanResponderGrant(e, g(0, 9)))
    act(() => void pan(1).onPanResponderMove(e, g(-40, 0)))
    act(() => pan(1).onPanResponderTerminate(e, g(-40, 0)))
    expect(onMove).toHaveBeenCalledTimes(1)
    expect(order()).toEqual(['1', '2', '3', '4'])
  })

  it('without `onMove` a card is a button and nothing else', () => {
    const { make } = strip({ onMove: undefined })
    expect(make).not.toHaveBeenCalled()
  })
})

describe('lists and menus', () => {
  it('a menu closes before the item runs, and takes two items of one name', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const order: string[] = []
    const item = { label: 'Same', onClick: () => order.push('item') }
    render(<Menu t={t} items={[item, { divider: true }, item]} onClose={() => order.push('close')} />)
    fireEvent.click(screen.getAllByRole('menuitem')[1] as Element)
    expect(order).toEqual(['close', 'item'])
    expect(error).not.toHaveBeenCalled()
  })

  it('the options of a list are options, in groups with a name', () => {
    const options = [
      { value: 'a', label: 'Alpha', group: 'First' },
      { value: 'b', label: 'Beta', disabled: true },
    ]
    render(<Select t={t} options={options} value="a" onChange={() => {}} defaultOpen placeholder="Pick" />)
    expect(screen.getByRole('listbox')).toBeTruthy()
    expect(screen.getByRole('group', { name: 'First' }).contains(screen.getByRole('option', { name: 'Alpha' }))).toBe(
      true,
    )
    const state = (name: string) => {
      const o = screen.getByRole('option', { name })
      return [o.getAttribute('aria-selected'), o.getAttribute('aria-disabled')]
    }
    expect([state('Alpha'), state('Beta')]).toEqual([
      ['true', null],
      ['false', 'true'],
    ])
  })

  it('a row without `onClick` answers no press; `leading` stands in for the icon', () => {
    const { container, rerender } = render(<ListRow t={t} title="Row" icon="home" leading={<Text>AB</Text>} />)
    const row = container.firstElementChild as HTMLElement
    expect([row.getAttribute('role'), row.getAttribute('tabindex'), row.style.cursor]).toEqual([null, null, ''])
    expect(screen.getByText('AB')).toBeTruthy()
    expect(container.querySelector('svg')).toBeNull()
    rerender(<ListRow t={t} title="Row" onClick={() => {}} />)
    expect(screen.getByRole('button', { name: 'Row' })).toBeTruthy()
  })

  it('a section counts the items it has, unless told of more', () => {
    const rows = [{ path: 'a', name: 'A' }]
    const section = { id: 's', name: 'S', icon: 'home' as const, rows }
    const { rerender } = render(<TreeSelect t={t} sections={[section]} value={['a']} />)
    expect(screen.getByText('1/1')).toBeTruthy()
    rerender(<TreeSelect t={t} sections={[{ ...section, total: 9 }]} value={['a']} />)
    expect(screen.getByText('1/9')).toBeTruthy()
    expect(document.querySelector('[aria-label*="1 of 9"]')).toBeTruthy()
  })
})

describe('the props of the web', () => {
  it('colours, words and content', () => {
    render(
      <>
        <Fab t={t} label="New file" />
        <Badge t={t} color="#010203" textColor="#040506">
          New
        </Badge>
        <EmptyState t={t} icon="home" title="Nothing" action={{ label: 'No', onClick: () => {} }}>
          <Text>Own content</Text>
        </EmptyState>
        <Tooltip t={t} label="Hint" open>
          <View />
        </Tooltip>
      </>,
    )
    act(() => vi.advanceTimersByTime(50))
    const fab = screen.getByRole('button', { name: 'New file' })
    expect([fab.textContent, fab.style.width]).toEqual(['New file', ''])
    expect(style(screen.getByText('New')).color).toContain('4, 5, 6')
    expect(boxOf(screen.getByText('New'), 'background-color')).toContain('1, 2, 3')
    expect(screen.getByText('Own content')).toBeTruthy()
    expect(screen.queryByText('No')).toBeNull()
    expect(screen.getByText('Hint')).toBeTruthy()
  })

  it('a bar takes a colour and a thickness; a value that is no number is not known', () => {
    render(<Progress t={t} value={2} color="rgb(1, 2, 3)" thickness={9} />)
    const bar = () => screen.getByRole('progressbar')
    expect(bar().getAttribute('aria-valuenow')).toBe('100')
    expect(style(bar()).height).toBe('9px')
    expect(style(bar().firstElementChild).backgroundColor).toContain('1, 2, 3')
  })
  it('NaN shows the endless bar', () => {
    render(<Progress t={t} value={Number.NaN} />)
    expect(screen.getByRole('progressbar').getAttribute('aria-busy')).toBe('true')
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBeNull()
  })

  it.each(['default', 'medium', 'small'] as const)('the %s size of the fields', (size) => {
    render(
      <>
        <TextField t={t} aria-label="a" size={size} />
        <NumberField t={t} aria-label="b" size={size} />
        <DatePicker t={t} aria-label="c" size={size} />
        <Combobox t={t} aria-label="d" options={[]} size={size} />
        <SearchBar t={t} placeholder="e" size={size} />
      </>,
    )
    const heights = [...document.querySelectorAll('input')].map((i) => boxOf(i, 'min-height'))
    const [field, search] = { default: ['44px', '42px'], medium: ['40px', '40px'], small: ['36px', '36px'] }[size]
    expect(heights).toEqual([field, field, field, field, search])
  })

  it('a text field has a place before and after the text; a text area its rows', () => {
    render(
      <>
        <TextField t={t} icon="home" suffix="ms" startAdornment={<Text>$</Text>} endAdornment={<Text>USD</Text>} />
        <TextArea t={t} aria-label="Notes" rows={2} />
      </>,
    )
    expect(screen.getByText('$')).toBeTruthy()
    expect(screen.getByText('USD')).toBeTruthy()
    expect(screen.queryByText('ms')).toBeNull()
    expect(document.querySelector('svg')).toBeNull()
    expect(boxOf(document.querySelector('textarea') as Element, 'min-height')).toBe('70px')
  })

  it('a disabled search bar takes no text and can’t be cleared', () => {
    const onChange = vi.fn()
    render(<SearchBar t={t} defaultValue="x" disabled onChange={onChange} />)
    const input = document.querySelector('input') as HTMLInputElement
    expect(input.readOnly || input.disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('a path field has the frame of a field, and can be off', () => {
    const onBrowse = vi.fn()
    const { rerender } = render(<PathField t={t} value="/a" label="Folder" required helper="Any" onBrowse={onBrowse} />)
    expect(screen.getByText('Folder', { exact: false })).toBeTruthy()
    expect(screen.getByText('Any')).toBeTruthy()
    const browse = () => screen.getByRole('button', { name: 'Browse, Folder' })
    fireEvent.click(browse())
    rerender(<PathField t={t} value="/a" label="Folder" disabled dragOver onBrowse={onBrowse} />)
    fireEvent.click(browse())
    expect(onBrowse).toHaveBeenCalledTimes(1)
    expect(screen.getByText('/a')).toBeTruthy() // no drop on a field that is off
  })
})

describe('texts', () => {
  it('a secret is neither corrected nor filled in', () => {
    render(<SecretField t={t} value="" onChange={() => {}} defaultEditing />)
    const input = document.querySelector('input') as HTMLInputElement
    expect(input.getAttribute('autocomplete')).toBe('off')
    expect(input.getAttribute('autocapitalize')).toBe('none')
    expect(input.getAttribute('autocorrect')).toBe('off')
  })

  it('a toast waits while the app is in the background', () => {
    const onClose = vi.fn()
    render(<Toast t={t} title="Saved" auto duration={1} onClose={onClose} />)
    const see = (state: string) => {
      vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state as DocumentVisibilityState)
      act(() => void document.dispatchEvent(new Event('visibilitychange')))
    }
    see('hidden')
    act(() => vi.advanceTimersByTime(5000))
    expect(onClose).not.toHaveBeenCalled()
    see('visible')
    act(() => vi.advanceTimersByTime(5000))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('an undo bar wraps its words', () => {
    render(<UndoBar t={t} label="A name so long that no phone holds it in one line" onUndo={() => {}} />)
    expect(style(screen.getByText(/A name/)).whiteSpace).not.toBe('nowrap')
  })
})

describe('a tap beside the text of a field', () => {
  it.each([
    ['TextField', <TextField key="f" t={t} icon="mail" testID="f" />],
    ['NumberField', <NumberField key="f" t={t} icon="mail" testID="f" />],
    ['DatePicker', <DatePicker key="f" t={t} testID="f" />],
    ['DateRangePicker', <DateRangePicker key="f" t={t} testID="f" />],
    ['TimePicker', <TimePicker key="f" t={t} testID="f" />],
  ])('%s: goes into it', (_, field) => {
    render(field)
    const input = screen.getByTestId('f').querySelector('input') as HTMLInputElement
    expect(document.activeElement).not.toBe(input)
    fireEvent.click(input.parentElement as HTMLElement)
    expect(document.activeElement).toBe(input)
  })
})
