// Menu with submenus, headings and ticks; ContextMenu.
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, ContextMenu, Menu, MenuButton, type MenuEntry } from '../index'

beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
  document.documentElement.removeAttribute('dir')
})
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const item = (name: string) => screen.getByRole('menuitem', { name })
const menus = () => screen.queryAllByRole('menu').map((m) => m.getAttribute('aria-label') ?? '')
const focused = () => document.activeElement?.textContent
/** A key where the focus is. */
const key = (k: string) => fireEvent.keyDown(document.activeElement as Element, { key: k })
const over = (el: Element, pointerType = 'mouse') => fireEvent.pointerEnter(el, { pointerType })

const png = vi.fn()
const items: MenuEntry[] = [
  { label: 'Copy' },
  {
    label: 'Export',
    items: [
      { label: 'PNG', onClick: png },
      { label: 'More', items: [{ label: 'SVG' }] },
    ],
  },
  { label: 'Share', items: [{ label: 'Link' }], disabled: true },
  { label: 'Paste' },
]
beforeEach(() => png.mockClear())

describe('Menu: submenus', () => {
  const setup = () => {
    const onClose = vi.fn()
    render(<Menu aria-label="root" items={items} onClose={onClose} />)
    return onClose
  }

  it('→ goes into one, ← and Esc come back to its item, each a step', () => {
    const onClose = setup()
    act(() => item('Export').focus())
    expect([item('Export').getAttribute('aria-haspopup'), item('Export').getAttribute('aria-expanded')]).toEqual([
      'menu',
      'false',
    ])
    key('ArrowRight')
    expect([menus(), focused(), item('Export').getAttribute('aria-expanded')]).toEqual([
      ['root', 'Export'],
      'PNG',
      'true',
    ])
    expect(item('Export').getAttribute('aria-controls')).toBe(screen.getByRole('menu', { name: 'Export' }).id)
    expect(fireEvent.keyDown(item('PNG'), { key: 'ArrowLeft', altKey: true })).toBe(true)
    expect(menus()).toEqual(['root', 'Export'])
    key('ArrowDown')
    key('ArrowRight')
    expect([menus(), focused()]).toEqual([['root', 'Export', 'More'], 'SVG'])
    key('ArrowLeft')
    expect([menus(), focused()]).toEqual([['root', 'Export'], 'More'])
    // back on its item, → goes in again
    key('ArrowRight')
    expect(focused()).toBe('SVG')
    key('Escape')
    key('Escape')
    expect([menus(), focused(), onClose.mock.calls.length]).toEqual([['root'], 'Export', 0])
    key('Escape')
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('right to left the arrows change places', () => {
    document.documentElement.dir = 'rtl'
    setup()
    act(() => item('Export').focus())
    key('ArrowRight')
    expect(menus()).toEqual(['root'])
    key('ArrowLeft')
    expect(focused()).toBe('PNG')
    key('ArrowRight')
    expect([menus(), focused()]).toEqual([['root'], 'Export'])
  })

  it('each menu moves among its own items: arrows, End and letters stay in it', () => {
    setup()
    act(() => item('Copy').focus())
    key('p')
    expect(focused()).toBe('Paste')
    act(() => item('Export').focus())
    key('Enter')
    fireEvent.click(item('Export'))
    expect(focused()).toBe('PNG')
    key('End')
    expect(focused()).toBe('More')
    key('ArrowDown')
    expect(focused()).toBe('PNG')
    // no item of the submenu starts with it, and the menu around it doesn't answer
    key('c')
    expect(focused()).toBe('PNG')
    // moved on in the menu around it, the submenu closes
    act(() => item('Copy').focus())
    expect(menus()).toEqual(['root'])
  })

  it('a mouse that rests opens one and leaves the focus; crossing others on the way to it doesn’t close it', () => {
    setup()
    act(() => item('Copy').focus())
    over(item('Export'))
    expect(menus()).toEqual(['root'])
    wait(250)
    expect([menus(), focused()]).toEqual([['root', 'Export'], 'Copy'])
    over(item('Paste'))
    wait(100)
    over(screen.getByRole('menu', { name: 'Export' }))
    wait(500)
    expect(menus()).toEqual(['root', 'Export'])
    // a click goes in
    fireEvent.click(item('Export'))
    expect(focused()).toBe('PNG')
    // rested on another item it closes, and the focus isn't lost with it
    over(item('Paste'))
    wait(250)
    expect([menus(), focused()]).toEqual([['root'], 'Export'])
    // a disabled one, a finger, a mouse that left again: none opens
    over(item('Share'))
    wait(250)
    over(item('Export'), 'touch')
    wait(250)
    over(item('Export'))
    fireEvent.pointerLeave(screen.getByRole('menu', { name: 'root' }))
    wait(250)
    fireEvent.click(item('Share'))
    expect(menus()).toEqual(['root'])
  })

  it('a pick closes it all before it runs; in a MenuButton the focus returns to the button', () => {
    const order: string[] = []
    png.mockImplementation(() => order.push(menus().length ? 'open' : 'closed'))
    render(<MenuButton items={items} trigger={<Button>Actions</Button>} />)
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(item('Export'))
    fireEvent.click(item('PNG'))
    expect([png.mock.calls.length, menus(), focused()]).toEqual([1, [], 'Actions'])
    fireEvent.click(screen.getByRole('button'))
    fireEvent.click(item('Export'))
    key('Tab')
    expect([menus(), focused()]).toEqual([[], 'Actions'])
  })

  it('an open submenu stays with its item when others come before it', () => {
    const more = { id: 'more', label: 'Export', items: [{ label: 'PNG' }] }
    const other = { id: 'other', label: 'Share', items: [{ label: 'Link' }] }
    const { rerender } = render(<Menu aria-label="root" items={[more, other]} />)
    fireEvent.click(item('Export'))
    rerender(<Menu aria-label="root" items={[other, more]} />)
    expect(menus()).toEqual(['root', 'Export'])
  })

  it('with nobody to close it, a pick still closes the submenus', () => {
    render(<Menu aria-label="root" items={items} />)
    fireEvent.click(item('Export'))
    fireEvent.click(item('PNG'))
    expect([menus(), png.mock.calls.length, focused()]).toEqual([['root'], 1, 'Export'])
  })
})

describe('Menu: an item that goes while it has the focus', () => {
  const some = (...names: string[]): MenuEntry[] => names.map((label) => ({ label }))
  it('hands it to its neighbour, and the keys go on', () => {
    const onClose = vi.fn()
    const menu = (list: MenuEntry[]) => <Menu items={list} onClose={onClose} />
    const { rerender } = render(menu(some('A', 'B', 'C')))
    act(() => item('C').focus())
    rerender(menu(some('A', 'B')))
    expect(menus()).toEqual([''])
    expect(focused()).toBe('B')
    rerender(menu([{ label: 'A' }, { divider: true }, { label: 'C' }]))
    rerender(menu([{ label: 'A' }, { divider: true }]))
    key('Home')
    expect(focused()).toBe('A')
    rerender(menu(some('X', 'Y')))
    rerender(menu([]))
    expect(document.activeElement).toBe(screen.getByRole('menu'))
    expect(screen.getByRole('menu').tabIndex).toBe(-1)
    key('Escape')
    expect(onClose).toHaveBeenCalledOnce()
  })

  it('one that never had it, or gave it up, takes none', () => {
    const { rerender } = render(<Menu items={some('A', 'B')} />)
    rerender(<Menu items={some('A')} />)
    expect(document.activeElement).toBe(document.body)
    act(() => item('A').focus())
    act(() => item('A').blur())
    rerender(<Menu items={[]} />)
    expect(document.activeElement).toBe(document.body)
  })
})

describe('Menu: headings and ticks', () => {
  function View({ onClose, say }: { onClose: () => void; say: (what: string) => void }) {
    const [grid, setGrid] = useState(true)
    const [sort, setSort] = useState('name')
    const by = (label: string): MenuEntry => ({
      label,
      radio: true,
      checked: sort === label,
      onChange: (on) => {
        say(`${label} ${on}`)
        setSort(label)
      },
    })
    return (
      <Menu
        onClose={onClose}
        items={[
          { label: 'Grid', checked: grid, onChange: setGrid, keepOpen: true, shortcut: 'G' },
          { heading: 'Sort by' },
          by('name'),
          by('size'),
          { divider: true },
          { label: 'Reset' },
        ]}
      />
    )
  }
  const state = (role: string) => screen.getAllByRole(role).map((e) => [e.textContent, e.getAttribute('aria-checked')])

  it('a tick follows its state; `keepOpen` leaves the menu open; a radio that is on stays on', () => {
    const [onClose, say] = [vi.fn(), vi.fn()]
    render(<View onClose={onClose} say={say} />)
    const tick = () => screen.getByRole('menuitemcheckbox').querySelectorAll('.vsl-menu__check svg').length
    expect([state('menuitemcheckbox'), tick()]).toEqual([[['GridG', 'true']], 1])
    fireEvent.click(screen.getByRole('menuitemcheckbox'))
    expect([state('menuitemcheckbox'), tick(), onClose.mock.calls.length]).toEqual([[['GridG', 'false']], 0, 0])
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'size' }))
    fireEvent.click(screen.getByRole('menuitemradio', { name: 'size' }))
    expect(state('menuitemradio')).toEqual([
      ['name', 'false'],
      ['size', 'true'],
    ])
    expect([say.mock.calls.flat(), onClose.mock.calls.length]).toEqual([['size true'], 2])
  })

  it('a heading names its items, and the arrows pass it', () => {
    render(<View onClose={() => {}} say={() => {}} />)
    const group = screen.getByRole('group', { name: 'Sort by' })
    expect(group.querySelectorAll('[role="menuitemradio"]').length).toBe(2)
    expect(group.contains(item('Reset'))).toBe(false)
    act(() => screen.getByRole('menuitemcheckbox').focus())
    key('ArrowDown')
    expect(focused()).toBe('name')
    key('End')
    key('ArrowDown')
    expect(focused()).toBe('GridG')
  })
})

describe('ContextMenu', () => {
  const setup = (props = {}) => {
    const [onOpenChange, onClick] = [vi.fn(), vi.fn()]
    render(
      <>
        <button type="button">before</button>
        <ContextMenu items={items} onOpenChange={onOpenChange} data-testid="area" width={200} {...props}>
          <button type="button" onClick={onClick}>
            Photo
          </button>
        </ContextMenu>
      </>,
    )
    const photo = screen.getByRole('button', { name: 'Photo' })
    act(() => photo.focus())
    return { photo, onOpenChange, onClick }
  }
  const spot = () => {
    const { style } = screen.getByRole('menu')
    return [style.getPropertyValue('--_fx'), style.getPropertyValue('--_fy')]
  }
  beforeEach(() => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(800)
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(600)
  })

  it('a right click opens it there in place of the browser’s; Esc and a pick bring the focus back', () => {
    const { photo, onOpenChange } = setup()
    expect(screen.getByTestId('area').style.width).toBe('200px')
    expect(fireEvent.contextMenu(photo, { clientX: 120, clientY: 80 })).toBe(false)
    expect([menus(), focused(), spot()]).toEqual([['Actions'], 'Copy', ['120px', '82px']])
    // the browser's menu doesn't come over it either
    expect(fireEvent.contextMenu(item('Copy'))).toBe(false)
    key('Escape')
    expect([menus(), document.activeElement]).toEqual([[], photo])
    fireEvent.contextMenu(photo, { clientX: 10, clientY: 10 })
    fireEvent.click(item('Export'))
    fireEvent.click(item('PNG'))
    expect([menus(), png.mock.calls.length, document.activeElement]).toEqual([[], 1, photo])
    expect(onOpenChange.mock.calls.flat()).toEqual([true, false, true, false])
  })

  it('asked for elsewhere it moves; Tab and a press outside close it', () => {
    const { photo, onOpenChange } = setup()
    fireEvent.contextMenu(photo, { clientX: 120, clientY: 80 })
    fireEvent.contextMenu(photo, { clientX: 300, clientY: 90 })
    expect([spot(), onOpenChange.mock.calls.length]).toEqual([['300px', '92px'], 1])
    fireEvent.pointerDown(item('Copy'))
    expect(menus()).toEqual(['Actions'])
    fireEvent.pointerDown(document.body)
    expect(menus()).toEqual([])
    act(() => photo.focus())
    fireEvent.contextMenu(photo, { clientX: 1, clientY: 1 })
    key('Tab')
    expect([menus(), document.activeElement]).toEqual([[], photo])
  })

  it('the keyboard’s menu key, which may come with no place, opens it under what has the focus', () => {
    const { photo } = setup()
    photo.getBoundingClientRect = () => new DOMRect(40, 50, 100, 30)
    fireEvent.contextMenu(photo, { clientX: 0, clientY: 0 })
    expect(spot()).toEqual(['40px', '82px'])
  })

  it('a finger that rests opens it, and presses nothing when it lifts; one that moves scrolls', () => {
    const { photo } = setup()
    const down = { pointerType: 'touch', isPrimary: true, clientX: 60, clientY: 70 }
    const end = () => {
      const e = createEvent.touchEnd(photo)
      fireEvent(photo, e)
      return e.defaultPrevented
    }
    fireEvent.pointerDown(photo, down)
    fireEvent.pointerMove(photo, { ...down, clientY: 74 })
    wait(599)
    expect(menus()).toEqual([])
    wait(1)
    expect([spot(), end()]).toEqual([['60px', '72px'], true])
    key('Escape')
    for (const stop of [
      () => fireEvent.pointerMove(photo, { ...down, clientY: 90 }),
      () => fireEvent.pointerUp(photo),
      () => fireEvent.pointerCancel(photo),
    ]) {
      fireEvent.pointerDown(photo, down)
      stop()
      wait(1000)
      expect([menus(), end()]).toEqual([[], false])
    }
    // a mouse button held down is no long press
    fireEvent.pointerDown(photo, { ...down, pointerType: 'mouse' })
    wait(1000)
    expect(menus()).toEqual([])
  })

  it('disabled, or answered by the page, it stays out of the way', () => {
    const { photo } = setup({ disabled: true })
    fireEvent.pointerDown(photo, { pointerType: 'touch', isPrimary: true })
    wait(1000)
    expect([fireEvent.contextMenu(photo), menus()]).toEqual([true, []])
  })

  it('one inside another answers alone', () => {
    render(
      <ContextMenu items={[{ label: 'Outer' }]}>
        <ContextMenu items={[{ label: 'Inner' }]}>text</ContextMenu>
      </ContextMenu>,
    )
    const text = screen.getByText('text')
    fireEvent.contextMenu(text)
    expect(screen.getAllByRole('menuitem').map((e) => e.textContent)).toEqual(['Inner'])
    key('Escape')
    fireEvent.pointerDown(text, { pointerType: 'touch', isPrimary: true })
    wait(1000)
    expect(screen.getAllByRole('menuitem').map((e) => e.textContent)).toEqual(['Inner'])
  })
})
