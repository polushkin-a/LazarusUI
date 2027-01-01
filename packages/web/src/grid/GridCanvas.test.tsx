import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { type CollisionRules, type DropRule, getTheme, maxSize } from '@unspoken/vessel-ui-core'
import { describe, expect, it, vi } from 'vitest'
import { ThemeScope } from '../theme'
import { GridCanvas } from './GridCanvas'
import type { GridItem } from './types'

const ITEMS: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1 },
  { key: 'c', x: 3, y: 1, w: 1, h: 1, locked: true },
]

let setOutside: (n: GridItem[]) => void = () => {}
function Grid(props: {
  onChange?: (n: GridItem[]) => void
  onRemove?: (k: string) => void
  rules?: CollisionRules<GridItem>
}) {
  const [items, setItems] = useState(ITEMS)
  setOutside = setItems
  return (
    <GridCanvas
      items={items}
      onChange={(n) => {
        props.onChange?.(n)
        setItems(n)
      }}
      cell={80}
      cols={4}
      rows={2}
      page={0}
      onPageChange={() => {}}
      maxPage={1}
      allowedSizes={() => [
        [1, 1],
        [2, 1],
      ]}
      onRemove={props.onRemove}
      rules={props.rules}
      renderTile={(w) => <span>{w.key}</span>}
    />
  )
}

const tile = (key: string) => screen.getByRole('group', { name: new RegExp(`^${key},`) })
const key = (el: Element, k: string, o: object = {}) => act(() => void fireEvent.keyDown(el, { key: k, ...o }))

describe('GridCanvas keyboard', () => {
  it('one tab stop; arrows move focus from tile to tile', () => {
    render(<Grid />)
    const tiles = ['a', 'b', 'c'].map(tile)
    expect(tiles.filter((t) => t.tabIndex === 0)).toEqual([tiles[0]])
    tiles[0].focus()
    key(tiles[0], 'ArrowRight')
    expect(document.activeElement).toBe(tiles[1])
    key(tiles[1], 'End')
    expect(document.activeElement).toBe(tiles[2])
  })

  it('Space picks a tile up, arrows carry it (others reflow), Space drops it — announced all the way', () => {
    const onChange = vi.fn()
    render(<Grid onChange={onChange} />)
    const a = tile('a')
    a.focus()
    key(a, ' ')
    expect(screen.getByText('a, 1×1 picked up.')).toBeTruthy()
    expect(a.dataset.held).toBe('true')
    key(a, 'ArrowRight')
    key(a, 'ArrowRight')
    expect(screen.getByText('Column 3, row 1, page 1.')).toBeTruthy()
    key(a, ' ')
    expect(onChange).toHaveBeenCalledOnce()
    expect(onChange.mock.calls[0][0].find((w: GridItem) => w.key === 'a')).toMatchObject({ x: 2, y: 0 })
    expect(screen.getByText('a, 1×1 dropped.')).toBeTruthy()
  })

  it('a drop keeps what changed in the layout while the tile was held', () => {
    const onChange = vi.fn()
    render(<Grid onChange={onChange} />)
    const a = tile('a')
    a.focus()
    key(a, ' ')
    key(a, 'ArrowDown')
    // Meanwhile the settings panel removes tile c.
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'c')))
    key(tile('a'), ' ')
    const laid = onChange.mock.calls[0][0] as GridItem[]
    expect(laid.map((w) => w.key).sort()).toEqual(['a', 'b'])
    expect(laid.find((w) => w.key === 'a')).toMatchObject({ x: 0, y: 1 })
  })

  it('Esc puts a held tile back; a locked tile does not lift', () => {
    const onChange = vi.fn()
    render(<Grid onChange={onChange} />)
    const a = tile('a')
    key(a, ' ')
    key(a, 'ArrowDown')
    key(a, 'Escape')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('Move cancelled.')).toBeTruthy()
    key(tile('c'), ' ')
    expect(screen.getByText('c, 1×1 is locked.')).toBeTruthy()
  })

  it('Shift + arrow resizes a cell at a time; Delete removes', () => {
    const onChange = vi.fn()
    const onRemove = vi.fn()
    render(<Grid onChange={onChange} onRemove={onRemove} />)
    const b = tile('b')
    key(b, 'ArrowRight', { shiftKey: true })
    expect(onChange.mock.calls[0][0].find((w: GridItem) => w.key === 'b')).toMatchObject({ w: 2, h: 1 })
    key(tile('a'), 'Delete')
    expect(onRemove).toHaveBeenCalledWith('a')
  })

  it('follows the collision rules: a refused move or resize changes nothing and says so', () => {
    const onChange = vi.fn()
    render(<Grid onChange={onChange} rules={{ push: false, swap: false, custom: [maxSize(1, 1)] }} />)
    const a = tile('a')
    key(a, ' ')
    key(a, 'ArrowRight') // onto b: no push, no swap
    expect(screen.getByText('Column 2, row 1, page 1. No room here.')).toBeTruthy()
    key(a, ' ')
    expect(onChange).not.toHaveBeenCalled()
    key(a, 'Escape')
    key(tile('b'), 'ArrowRight', { shiftKey: true }) // 2×1 breaks maxSize(1, 1)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByText('No room here.')).toBeTruthy()
  })

  it('keyboard focus shows the tile’s edit affordances, as hover does', () => {
    render(<Grid onRemove={() => {}} />)
    const a = tile('a')
    expect(screen.queryByRole('button', { name: 'Remove tile' })).toBeNull()
    act(() => a.focus())
    expect(screen.getByRole('button', { name: 'Remove tile' })).toBeTruthy()
  })
})

describe('GridCanvas pointer', () => {
  it('a press still waiting to lift dies with the canvas: no drag starts after unmount', () => {
    vi.useFakeTimers()
    try {
      const onDragActiveChange = vi.fn()
      const { unmount } = render(
        <GridCanvas
          items={ITEMS}
          onChange={() => {}}
          cell={80}
          cols={4}
          rows={2}
          page={0}
          onPageChange={() => {}}
          maxPage={1}
          allowedSizes={() => [[1, 1]]}
          onDragActiveChange={onDragActiveChange}
          renderTile={(w) => <span>{w.key}</span>}
        />,
      )
      fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10 })
      unmount()
      act(() => void vi.advanceTimersByTime(1000))
      expect(onDragActiveChange).not.toHaveBeenCalled()
      // and no window listener from the press is left to fire either
      act(() => void window.dispatchEvent(new Event('pointerup')))
      expect(onDragActiveChange).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })

  it('a held press lifts the tile (control: the hold timer itself works)', () => {
    vi.useFakeTimers()
    try {
      const onDragActiveChange = vi.fn()
      render(
        <GridCanvas
          items={ITEMS}
          onChange={() => {}}
          cell={80}
          cols={4}
          rows={2}
          page={0}
          onPageChange={() => {}}
          maxPage={1}
          allowedSizes={() => [[1, 1]]}
          onDragActiveChange={onDragActiveChange}
          renderTile={(w) => <span>{w.key}</span>}
        />,
      )
      fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10 })
      act(() => void vi.advanceTimersByTime(600))
      expect(onDragActiveChange).toHaveBeenCalledWith(true, 'a')
      act(() => void window.dispatchEvent(new PointerEvent('pointercancel')))
      expect(onDragActiveChange).toHaveBeenLastCalledWith(false)
    } finally {
      vi.useRealTimers()
    }
  })
})

describe('GridCanvas texts', () => {
  const RU = {
    remove: 'Убрать',
    locked: 'Закреплено',
    rotate: 'Повернуть',
    noRoomToRotate: 'Некуда повернуть',
    grow: 'Больше',
    shrink: 'Меньше',
    noRoom: 'Нет места',
  }
  const canvas = (
    labels?: typeof RU,
    onDragActiveChange?: () => void,
    onChange: (n: GridItem[]) => void = () => {},
  ) => (
    <GridCanvas
      items={[
        { key: 'a', x: 0, y: 0, w: 2, h: 1 },
        { key: 'c', x: 3, y: 1, w: 1, h: 1, locked: true },
      ]}
      onChange={onChange}
      cell={80}
      cols={4}
      rows={2}
      page={0}
      onPageChange={() => {}}
      maxPage={1}
      allowedSizes={() => [
        [1, 1],
        [2, 1],
        [1, 2],
      ]}
      canRotate={() => true}
      onRemove={() => {}}
      onDragActiveChange={onDragActiveChange}
      labels={labels}
      renderTile={(w) => <span>{w.key}</span>}
    />
  )

  it('the chrome on a tile speaks the given language', () => {
    render(canvas(RU))
    act(() => tile('a').focus())
    expect(screen.getByRole('button', { name: 'Убрать' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Повернуть' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove tile' })).toBeNull()
    act(() => tile('c').focus())
    expect(screen.getByRole('img', { name: 'Закреплено' })).toBeTruthy()
  })

  it('…and English without labels', () => {
    render(canvas())
    act(() => tile('a').focus())
    expect(screen.getByRole('button', { name: 'Remove tile' })).toBeTruthy()
    expect(screen.getByRole('button', { name: 'Rotate tile' })).toBeTruthy()
  })

  it('a pointer drag onto a locked tile labels its ghost with the given “no room”, and the drop changes nothing', () => {
    const onChange = vi.fn()
    render(canvas(RU, undefined, onChange))
    fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10 })
    // past the 5px slop: the tile lifts; then over the locked tile's row (cell 2,1 → covers 3,1)
    act(() => void window.dispatchEvent(new PointerEvent('pointermove', { clientX: 30, clientY: 10 })))
    act(() => void window.dispatchEvent(new PointerEvent('pointermove', { clientX: 10 + 2 * 90, clientY: 10 + 90 })))
    expect(screen.getByText('Нет места')).toBeTruthy()
    expect(screen.queryByText('No room')).toBeNull()
    act(() => void window.dispatchEvent(new PointerEvent('pointerup', { clientX: 10 + 2 * 90, clientY: 10 + 90 })))
    expect(onChange).not.toHaveBeenCalled()
  })
})

describe('GridCanvas lifted tile', () => {
  const lift = () => {
    fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10 })
    act(() => void window.dispatchEvent(new PointerEvent('pointermove', { clientX: 30, clientY: 10 })))
    const el = document.querySelector('.vsl-grid-drag') as HTMLElement
    const themed = !!el.closest('.vsl-theme-scope')
    // A picture of the tile: Tab reaches nothing in it.
    expect(el.hasAttribute('inert')).toBe(true)
    act(() => void window.dispatchEvent(new PointerEvent('pointercancel')))
    return themed
  }
  const scoped = () =>
    render(
      <ThemeScope theme={getTheme('peach', 'light')}>
        <Grid />
      </ThemeScope>,
    )

  it('rises to the top layer from inside its theme scope', () => {
    const show = vi.fn()
    const hide = vi.fn()
    Object.assign(HTMLElement.prototype, { showPopover: show, hidePopover: hide })
    try {
      scoped()
      expect(lift()).toBe(true)
      expect(show).toHaveBeenCalledOnce()
      expect(hide).toHaveBeenCalledOnce()
    } finally {
      const proto = HTMLElement.prototype as { showPopover?: unknown; hidePopover?: unknown }
      delete proto.showPopover
      delete proto.hidePopover
    }
  })

  it('goes to <body> in a browser without popovers', () => {
    scoped()
    expect(lift()).toBe(false)
  })
})

describe('an item dragged in from outside', () => {
  const canvas = (p: { pendingItem: { w: number; h: number } | Omit<GridItem, 'x' | 'y'>; rules?: CollisionRules }) => {
    const onDropExternal = vi.fn()
    render(
      <GridCanvas
        items={ITEMS}
        onChange={() => {}}
        cell={80}
        gap={0}
        cols={4}
        rows={2}
        page={0}
        onPageChange={() => {}}
        maxPage={1}
        allowedSizes={() => [[1, 1]]}
        labels={{ noRoom: 'Нет места' }}
        onDropExternal={onDropExternal}
        renderTile={(w) => <span>{w.key}</span>}
        {...p}
      />,
    )
    const area = screen.getByRole('group', { name: 'Tiles' })
    area.getBoundingClientRect = () => ({ left: 0, top: 0, width: 320, height: 160 }) as DOMRect
    // happy-dom's drag events carry no pointer position: set it.
    const fire = (type: 'dragOver' | 'drop') => (col: number, row: number) => {
      const e = createEvent[type](area)
      Object.defineProperties(e, { clientX: { value: col * 80 + 40 }, clientY: { value: row * 80 + 40 } })
      fireEvent(area, e)
    }
    return { over: fire('dragOver'), drop: fire('drop'), onDropExternal }
  }

  it('shows a red ghost over a locked tile and a green one where it lands', () => {
    const { over, drop, onDropExternal } = canvas({ pendingItem: { w: 1, h: 1 } })
    over(2, 0)
    expect(screen.getByText('1×1')).toBeTruthy()
    over(3, 1) // c is locked there
    expect(screen.getByText('Нет места')).toBeTruthy()
    drop(3, 1)
    expect(onDropExternal).toHaveBeenCalledWith(3, 1) // the app may still put it somewhere free
  })

  it('asks rules of your own about a whole item only', () => {
    const small = vi.fn<DropRule>(({ moved }) => moved.w < 2)
    const { over } = canvas({ pendingItem: { w: 2, h: 1 }, rules: { custom: [small] } })
    over(1, 1)
    expect(small).not.toHaveBeenCalled()
    expect(screen.getByText('2×1')).toBeTruthy()
  })

  it('…and shows what they say', () => {
    const { over } = canvas({ pendingItem: { key: 'n', w: 2, h: 1 }, rules: { custom: [maxSize(1, 1)] } })
    over(1, 1)
    expect(screen.getByText('Нет места')).toBeTruthy()
  })
})

describe('GridCanvas work per render', () => {
  it('asks the rules about resizing only the tile that shows its pads', () => {
    const rule = vi.fn(() => true)
    render(<Grid rules={{ custom: [rule] }} />)
    expect(rule).not.toHaveBeenCalled()
    act(() => tile('b').focus()) // room on its right
    expect(rule).toHaveBeenCalled()
  })
})

describe('GridCanvas while something else changes', () => {
  const at = (key: string) => {
    const s = tile(key).style
    return [s.getPropertyValue('--_x'), s.getPropertyValue('--_y')].map((v) => Number.parseFloat(v))
  }
  const lift = (el: Element) => {
    vi.useFakeTimers()
    fireEvent.pointerDown(el, { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
    act(() => void vi.advanceTimersByTime(600))
    vi.useRealTimers()
  }
  const drop = () => act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))

  it('a tile held by the keyboard sees the others as they are now', () => {
    render(<Grid />)
    const a = tile('a')
    act(() => a.focus())
    key(a, ' ')
    key(a, 'ArrowDown')
    const before = at('b')
    act(() => setOutside(ITEMS.map((w) => (w.key === 'b' ? { ...w, x: 2 } : w))))
    expect(at('b')[0]).toBeGreaterThan(before[0] as number)
  })

  it('…and one held by the pointer too; when the held one is removed the rest stay as they are', () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 350, 170))
    render(<Grid />)
    lift(tile('a'))
    act(() => void fireEvent.pointerMove(window, { pointerId: 1, clientX: 10, clientY: 100 }))
    const before = at('b')
    act(() => setOutside(ITEMS.map((w) => (w.key === 'b' ? { ...w, x: 2 } : w))))
    expect(at('b')[0]).toBeGreaterThan(before[0] as number)
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'a')))
    expect(at('b')).toEqual(before)
    drop()
    vi.restoreAllMocks()
  })

  it('a held tile that is removed is held no more: the keys are the next tile’s own', () => {
    const onChange = vi.fn()
    render(<Grid onChange={onChange} />)
    key(tile('a'), ' ')
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'a')))
    key(tile('b'), ' ')
    expect(screen.getByText('b, 1×1 picked up.')).toBeTruthy()
  })

  it('a key held down acts once: Space picks up and stays, Delete removes one tile', () => {
    const [onRemove, onChange] = [vi.fn(), vi.fn()]
    render(<Grid onRemove={onRemove} onChange={onChange} />)
    const a = tile('a')
    key(a, ' ')
    key(a, ' ', { repeat: true })
    expect(a.dataset.held).toBe('true')
    key(a, 'ArrowRight', { repeat: true }) // an arrow goes on
    expect(screen.getByText('Column 2, row 1, page 1.')).toBeTruthy()
    key(a, 'Escape')
    key(a, 'Delete')
    key(tile('b'), 'Delete', { repeat: true })
    expect(onRemove.mock.calls).toEqual([['a']])
  })

  it('a grid that keeps its page steps back from one that has emptied; a given page is the app’s', () => {
    const two = [...ITEMS, { key: 'd', x: 0, y: 2, w: 1, h: 1 }]
    const props = { cell: 80, cols: 4, rows: 2, allowedSizes: () => [] as [number, number][], onChange: () => {} }
    const renderTile = (w: GridItem) => w.key
    const names = () => screen.queryAllByRole('group').flatMap((g) => g.dataset.key ?? [])
    const { rerender } = render(<GridCanvas {...props} renderTile={renderTile} items={two} defaultPage={1} />)
    expect(names()).toEqual(['d'])
    rerender(<GridCanvas {...props} renderTile={renderTile} items={ITEMS} defaultPage={1} />)
    expect(names()).toEqual(['a', 'b', 'c'])
    const onPageChange = vi.fn()
    const given = { ...props, renderTile, page: 1, onPageChange }
    rerender(<GridCanvas key="2" {...given} items={two} />)
    rerender(<GridCanvas key="2" {...given} items={ITEMS} />)
    expect(onPageChange).not.toHaveBeenCalled()
  })

  it('a held tile that is removed and brought back by an undo is not in the hand again', () => {
    render(<Grid />)
    act(() => tile('a').focus())
    key(tile('a'), ' ')
    key(tile('a'), 'ArrowDown')
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'a')))
    expect(screen.getByText('Move cancelled.')).toBeTruthy()
    act(() => setOutside(ITEMS))
    const [x, y] = at('a')
    key(tile('a'), 'ArrowDown')
    expect(at('a')).toEqual([x, y])
    expect(screen.getByText('Move cancelled.')).toBeTruthy()
  })

  it('another tile that is taken away leaves the resize ghost of this one', () => {
    const { container } = render(<Grid />)
    act(() => tile('a').focus())
    fireEvent.pointerMove(tile('b'))
    for (const pad of tile('b').querySelectorAll('.vsl-grid-canvas__pad')) fireEvent.pointerEnter(pad)
    fireEvent.pointerEnter(container.querySelector('.vsl-grid-canvas__arrows button:not(:disabled)') as Element)
    expect(container.querySelector('.vsl-grid-canvas__placed')).not.toBeNull()
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'a')))
    expect(container.querySelector('.vsl-grid-canvas__placed')).not.toBeNull()
  })

  it('a tile removed or locked with a resize shown takes its ghost with it', () => {
    const { container } = render(<Grid onRemove={() => {}} />)
    const ghost = () => container.querySelector('.vsl-grid-canvas__placed')
    const show = () => {
      act(() => tile('b').focus())
      for (const pad of container.querySelectorAll('.vsl-grid-canvas__pad')) fireEvent.pointerEnter(pad)
      const arrow = container.querySelector('.vsl-grid-canvas__arrows button:not(:disabled)') as Element
      fireEvent.pointerEnter(arrow)
      expect(ghost()).not.toBeNull()
    }
    show()
    act(() => setOutside(ITEMS.map((w) => (w.key === 'b' ? { ...w, locked: true } : w))))
    expect(ghost()).toBeNull()
    act(() => setOutside(ITEMS))
    show()
    act(() => setOutside(ITEMS.filter((w) => w.key !== 'b')))
    expect(ghost()).toBeNull()
  })
})
