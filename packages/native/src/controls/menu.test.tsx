// Menu with submenus, headings and ticks; ContextMenu.
import { act, fireEvent, render, screen } from '@testing-library/react'
import { I18nManager, Platform } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Button } from './buttons'
import { Card } from './card'
import { ContextMenu } from './contextmenu'
import { Menu } from './menu'
import type { MenuEntry } from './menuitems'
import { MenuButton } from './popover'
import { ListRow } from './surfaces'

const os = Platform.OS
beforeEach(() => void vi.useFakeTimers())
afterEach(() => {
  ;(Platform as { OS: string }).OS = os
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const wait = (ms: number) => act(() => void vi.advanceTimersByTime(ms))
const rows = () => screen.queryAllByRole('menuitem').map((e) => e.getAttribute('aria-label') ?? e.textContent)
const press = (name: string) => fireEvent.click(screen.getByRole('menuitem', { name }))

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
]

describe('Menu', () => {
  it('a submenu takes the menu’s place, with a way back over it; a pick closes it all', () => {
    const onClose = vi.fn()
    const { rerender } = render(<Menu items={items} onClose={onClose} />)
    const more = screen.getByRole('menuitem', { name: 'Export' })
    expect([more.getAttribute('aria-haspopup'), more.getAttribute('aria-expanded')]).toEqual(['menu', 'false'])
    press('Export')
    expect(rows()).toEqual(['Back, Export', 'PNG', 'More'])
    press('More')
    expect(rows()).toEqual(['Back, More', 'SVG'])
    press('Back, More')
    press('More')
    press('Back, More')
    expect(rows()).toEqual(['Back, Export', 'PNG', 'More'])
    press('Back, Export')
    expect([rows(), onClose.mock.calls.length]).toEqual([['Copy', 'Export'], 0])
    press('Export')
    press('PNG')
    expect([rows(), onClose.mock.calls.length, png.mock.calls.length]).toEqual([['Copy', 'Export'], 1, 1])
    // the items change under it
    press('Export')
    press('More')
    rerender(<Menu items={[{ label: 'Copy' }, { label: 'Export', items: [{ label: 'PNG' }] }]} />)
    expect(rows()).toEqual(['Back, Export', 'PNG'])
    rerender(<Menu items={[{ label: 'Copy' }]} />)
    expect(rows()).toEqual(['Copy'])
  })

  it('headings, ticks and radios; `keepOpen` leaves the menu open', () => {
    const [onClose, grid, size, name] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()]
    const look: MenuEntry[] = [
      { label: 'Grid', checked: true, onChange: grid, keepOpen: true },
      { heading: 'Sort by' },
      { label: 'Name', radio: true, checked: true, onChange: name },
      { label: 'Size', radio: true, checked: false, onChange: size },
    ]
    render(<Menu items={look} onClose={onClose} />)
    const all = [...screen.getAllByRole('menuitemcheckbox'), ...screen.getAllByRole('menuitemradio')]
    expect(all.map((e) => [e.textContent, e.getAttribute('aria-checked'), e.querySelectorAll('svg').length])).toEqual([
      ['Grid', 'true', 1],
      ['Name', 'true', 1],
      ['Size', 'false', 0],
    ])
    expect(screen.getByRole('group', { name: 'Sort by' }).contains(all[1] as Element)).toBe(true)
    fireEvent.click(all[0] as Element)
    expect([grid.mock.calls, onClose.mock.calls.length]).toEqual([[[false]], 0])
    fireEvent.click(all[1] as Element)
    fireEvent.click(all[2] as Element)
    expect([name.mock.calls, size.mock.calls, onClose.mock.calls.length]).toEqual([[], [[true]], 2])
  })

  it('a phone, which knows no such menu items, hears a checkbox and a radio button', () => {
    ;(Platform as { OS: string }).OS = 'ios'
    render(
      <Menu
        items={[
          { label: 'Grid', checked: true },
          { label: 'Name', radio: true, checked: false },
        ]}
      />,
    )
    expect([screen.getByRole('checkbox').textContent, screen.getByRole('radio').textContent]).toEqual(['Grid', 'Name'])
  })

  it('right to left its arrows turn', () => {
    const arrows = () => {
      const { container, unmount } = render(<Menu items={items} />)
      const paths = () => [...container.querySelectorAll('path')].map((p) => p.getAttribute('d'))
      const [on] = paths()
      press('Export')
      const [back] = paths()
      unmount()
      return [on, back]
    }
    const [on, back] = arrows()
    Object.assign(I18nManager, { isRTL: true })
    try {
      expect(arrows()).toEqual([back, on])
    } finally {
      Object.assign(I18nManager, { isRTL: false })
    }
  })

  it('in a MenuButton a submenu keeps the menu open', () => {
    render(<MenuButton defaultOpen items={items} trigger={<Button>Actions</Button>} />)
    wait(50)
    press('Export')
    expect(rows()).toEqual(['Back, Export', 'PNG', 'More'])
  })
})

describe('ContextMenu', () => {
  beforeEach(() => {
    vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(400)
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(700)
    act(() => void window.dispatchEvent(new Event('resize')))
  })
  const setup = (props = {}) => {
    const [onOpenChange, onClick] = [vi.fn(), vi.fn()]
    const view = render(
      <ContextMenu items={items} onOpenChange={onOpenChange} testID="area" width={200} {...props}>
        <Button onClick={onClick}>Photo</Button>
      </ContextMenu>,
    )
    return { ...view, photo: screen.getByRole('button', { name: 'Photo' }), onOpenChange, onClick }
  }
  /** Where the menu stands. */
  const spot = () => {
    let e = screen.getByRole('menu', { hidden: true }) as HTMLElement
    while (e.style.position !== 'absolute') e = e.parentElement as HTMLElement
    layout(e, 240, 90)
    return [e.style.left, e.style.top]
  }
  const at = (clientX: number, clientY: number) => {
    const t = { clientX, clientY, pageX: clientX, pageY: clientY + 1000, identifier: 1 }
    return { touches: [t], changedTouches: [t] }
  }

  it('a finger that rests opens it there, and the button under it isn’t pressed', () => {
    const { photo, onOpenChange, onClick } = setup()
    expect(screen.getByTestId('area').style.width).toBe('200px')
    fireEvent.touchStart(photo, at(60, 70))
    fireEvent.touchMove(photo, at(62, 73))
    wait(499)
    expect(screen.queryByRole('menu', { hidden: true })).toBeNull()
    wait(1)
    expect([spot(), onOpenChange.mock.calls]).toEqual([['60px', '72px'], [[true]]])
    expect(screen.getByRole('menu', { hidden: true }).getAttribute('aria-label')).toBe('Actions')
    fireEvent.touchMove(photo, at(63, 74))
    fireEvent.touchEnd(photo, at(63, 74))
    fireEvent.click(screen.getAllByRole('menuitem', { hidden: true })[0] as Element)
    expect([onOpenChange.mock.calls.flat(), onClick.mock.calls.length]).toEqual([[true, false], 0])
  })

  it('a card or a button held that long is not pressed as the finger lifts; outside of a menu it is', () => {
    const onClick = vi.fn()
    const pair = [<Card key="c" title="Card" onClick={onClick} />, <ListRow key="r" title="Row" onClick={onClick} />]
    const { rerender } = render(<ContextMenu items={items}>{pair}</ContextMenu>)
    const hold = () => {
      for (const name of ['Card', 'Row']) {
        const el = screen.getByRole('button', { name })
        fireEvent.mouseDown(el, { button: 0 })
        wait(600)
        fireEvent.mouseUp(el, { button: 0 })
        fireEvent.click(el)
      }
      return onClick.mock.calls.length
    }
    expect(hold()).toBe(0)
    rerender(pair)
    expect(hold()).toBe(2)
  })

  it('one that moves, lifts or is taken by a scroll, or two of them, open nothing', () => {
    const { photo, unmount } = setup()
    for (const stop of [
      () => fireEvent.touchMove(photo, at(60, 90)),
      () => fireEvent.touchEnd(photo, at(60, 70)),
      () => fireEvent.touchCancel(photo, at(60, 70)),
      () => fireEvent.touchStart(photo, { ...at(60, 70), touches: [...at(60, 70).touches, ...at(9, 9).touches] }),
    ]) {
      fireEvent.touchStart(photo, at(60, 70))
      stop()
      wait(1000)
      expect(screen.queryByRole('menu', { hidden: true })).toBeNull()
    }
    fireEvent.touchStart(photo, at(60, 70))
    unmount()
    wait(1000)
  })

  it('in the browser a right click and the menu key open it too', () => {
    const { photo } = setup()
    expect(fireEvent.contextMenu(photo, { clientX: 30, clientY: 40 })).toBe(false)
    expect(spot()).toEqual(['30px', '42px'])
    fireEvent.click(document.querySelector('[aria-modal] [tabindex="-1"]') as Element)
    wait(1000)
    expect(screen.queryByRole('menu', { hidden: true })).toBeNull()
    screen.getByTestId('area').getBoundingClientRect = () => new DOMRect(40, 50, 100, 30)
    fireEvent.contextMenu(photo, { clientX: 0, clientY: 0 })
    expect(spot()).toEqual(['40px', '82px'])
  })

  it('disabled it leaves presses and the browser’s own menu alone; one inside another answers alone', () => {
    const { photo } = setup({ disabled: true })
    fireEvent.touchStart(photo, at(60, 70))
    wait(1000)
    expect([fireEvent.contextMenu(photo), screen.queryByRole('menu', { hidden: true })]).toEqual([true, null])
    render(
      <ContextMenu items={[{ label: 'Outer' }]}>
        <ContextMenu items={[{ label: 'Inner' }]}>
          <span>text</span>
        </ContextMenu>
      </ContextMenu>,
    )
    const text = screen.getByText('text')
    const shown = () => screen.getAllByRole('menuitem', { hidden: true }).map((e) => e.textContent)
    fireEvent.touchStart(text, at(60, 70))
    wait(500)
    expect(shown()).toEqual(['Inner'])
    fireEvent.contextMenu(text)
    expect(shown()).toEqual(['Inner'])
  })
})
