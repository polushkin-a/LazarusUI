// The grid by the keyboard, beyond a plain move: what each key does at the ends, on a locked tile and with no room, and
// where the focus is when the tile it was on goes away.
import { act, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GridCanvas, type GridCanvasProps } from './GridCanvas'
import type { GridItem } from './types'

const at = (key: string, x: number, y: number, more: Partial<GridItem> = {}): GridItem => ({
  ...{ key, x, y, w: 1, h: 1 },
  ...more,
})
const onChange = vi.fn()
let setItems: (n: GridItem[]) => void
/** 4 × 2 cells of 80 px. */
function Grid({ start, ...props }: { start: GridItem[] } & Partial<GridCanvasProps<GridItem>>) {
  const [items, set] = useState(start)
  setItems = (n) => act(() => set(n))
  return (
    <GridCanvas
      items={items}
      onChange={(n) => {
        onChange(Object.fromEntries(n.map((w) => [w.key, [w.x, w.y, w.w, w.h]])))
        set(n)
      }}
      onRemove={(key) => set((l) => l.filter((w) => w.key !== key))}
      cell={80}
      gap={0}
      cols={4}
      rows={2}
      allowedSizes={() => [
        [1, 1],
        [2, 1],
        [1, 2],
      ]}
      canRotate={() => true}
      renderTile={(w) => w.key}
      {...props}
    />
  )
}
const tile = (key: string) => document.querySelector(`[data-key="${key}"]`) as HTMLElement
const shown = () => [...document.querySelectorAll<HTMLElement>('[data-key]')].map((e) => e.dataset.key).sort()
const cell = (key: string) => ['--_x', '--_y'].map((v) => Number.parseFloat(tile(key).style.getPropertyValue(v)) / 80)
const focused = () => (document.activeElement as HTMLElement).dataset.key ?? document.activeElement?.tagName
const said = () => document.querySelector('[aria-live]')?.textContent
const focus = (key: string) => act(() => tile(key).focus())
/** Presses each key where the focus is; whether the grid took the last one. */
const press = (...keys: (string | [string, object])[]) =>
  keys
    .map((k) => (typeof k === 'string' ? { key: k } : { key: k[0], ...k[1] }))
    .map((init) => {
      const el = document.activeElement as Element
      const e = createEvent.keyDown(el, init)
      fireEvent(el, e)
      return e.defaultPrevented
    })
    .at(-1)
const SHIFT = { shiftKey: true }

beforeEach(() => {
  onChange.mockClear()
  vi.useFakeTimers()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 160))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('a key on a tile', () => {
  const start = [at('a', 0, 0), at('b', 1, 0), at('l', 2, 0, { locked: true })]

  it('moves the focus to the next tile and the one before, and stays at the ends', () => {
    render(<Grid start={start} />)
    focus('a')
    press('ArrowLeft')
    expect(focused()).toBe('a')
    press('ArrowDown', 'ArrowRight', 'ArrowRight')
    expect(focused()).toBe('l')
    press('ArrowUp')
    expect(focused()).toBe('b')
    press('End', 'Home')
    expect(focused()).toBe('a')
  })

  it('Enter selects it', () => {
    const onSelect = vi.fn()
    render(<Grid start={start} onSelect={onSelect} />)
    focus('b')
    press('Enter')
    expect(onSelect.mock.calls).toEqual([['b']])
  })

  it('does nothing to a locked one, and says why', () => {
    render(<Grid start={start} />)
    focus('l')
    for (const key of [['ArrowRight', SHIFT], 'r', ' '] as const) {
      press('Home', 'End', key as string)
      expect(said()).toBe('l, 1×1 is locked.')
    }
    expect(press('Delete')).toBe(false)
    expect([onChange.mock.calls, shown()]).toEqual([[], ['a', 'b', 'l']])
  })

  it('R turns it, and says so when there is no room; Ctrl + R is the browser’s', () => {
    render(<Grid start={[at('a', 0, 0, { w: 2 })]} />)
    focus('a')
    expect(press(['r', { ctrlKey: true }])).toBe(false)
    expect(press('R')).toBe(true)
    expect([onChange.mock.calls, said()]).toEqual([[[{ a: [0, 0, 1, 2] }]], 'a, 2×1 is now 1×2.'])
    setItems([at('a', 0, 1, { w: 2 }), ...[0, 1, 2, 3].map((x) => at(`l${x}`, x, 0, { locked: true }))])
    press('r')
    expect([onChange.mock.calls.length, said()]).toEqual([1, 'No room here.'])
  })

  it('leaves alone what it has no use for, and the keys of a control inside a tile', () => {
    render(
      <Grid
        start={start}
        canRotate={undefined}
        onRemove={undefined}
        liveTile={() => true}
        renderTile={(w) => <input aria-label={w.key} />}
      />,
    )
    focus('a')
    for (const key of ['x', 'r', 'Delete', 'Tab', 'PageDown']) expect(press(key), key).toBe(false)
    act(() => tile('a').querySelector('input')?.focus())
    for (const key of [' ', 'ArrowRight', 'Enter']) expect(press(key), key).toBe(false)
    expect([focused(), onChange.mock.calls]).toEqual(['INPUT', []])
  })
})

describe('a tile held by the keys', () => {
  it('stays on the grid and on its page, and takes no other keys but Tab', () => {
    render(<Grid start={[at('a', 0, 0)]} />)
    focus('a')
    press(' ', 'ArrowLeft', 'ArrowUp')
    expect(cell('a')).toEqual([0, 0])
    press('ArrowDown', 'ArrowDown')
    expect(cell('a')).toEqual([0, 1])
    expect([press('PageUp'), press('x'), press('Tab')]).toEqual([true, false, false])
    expect(tile('a').dataset.held).toBe('true')
    press('Enter')
    expect(onChange.mock.calls).toEqual([[{ a: [0, 1, 1, 1] }]])
  })

  it('with no room under it is shown there, over the others, and can go on', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 0, 1), at('l', 1, 0, { locked: true })]} />)
    focus('a')
    press(' ', 'ArrowRight')
    expect([cell('a'), cell('l'), cell('b'), tile('a').dataset.invalid]).toEqual([[1, 0], [1, 0], [0, 1], ''])
    press('ArrowRight', ' ')
    expect(onChange.mock.lastCall?.[0].a).toEqual([2, 0, 1, 1])
  })

  it('…also on another page, where it can be moved on, or put back', () => {
    const start = [at('a', 0, 0), at('b', 1, 0), at('l', 0, 2, { locked: true })]
    render(<Grid start={start} />)
    focus('a')
    press(' ', 'PageDown')
    expect([shown(), focused(), cell('a'), said()]).toEqual([
      ...[['a', 'l'], 'a', [0, 0]],
      'Column 1, row 1, page 2. No room here.',
    ])
    press(' ') // refused: still in the hand
    expect([tile('a').dataset.held, onChange.mock.calls]).toEqual(['true', []])
    press('Escape')
    expect([shown(), focused()]).toEqual([['a', 'b'], 'a'])
    press(' ', 'PageDown', 'ArrowRight', ' ')
    expect([onChange.mock.lastCall?.[0].a, focused()]).toEqual([[1, 2, 1, 1], 'a'])
  })

  it('is let go when the pointer takes a tile, and back on its page', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 2)]} />)
    focus('a')
    press(' ', 'PageDown')
    expect(shown()).toEqual(['a', 'b'])
    fireEvent.pointerDown(tile('b'), { button: 0, pointerId: 1 })
    expect([shown(), said(), document.querySelector('[data-held]')]).toEqual([['a'], 'Move cancelled.', null])
    act(() => void vi.advanceTimersByTime(1000))
    act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
    expect(onChange).not.toHaveBeenCalled()
  })

  it('is let go when the focus leaves the grid, not when it goes to a control in it', () => {
    render(
      <>
        <Grid
          start={[at('a', 0, 0), at('b', 1, 0)]}
          liveTile={() => true}
          renderTile={(w) => <input aria-label={w.key} />}
        />
        <button type="button">Out</button>
      </>,
    )
    focus('a')
    press(' ')
    act(() => screen.getByLabelText('b').focus())
    expect(tile('a').dataset.held).toBe('true')
    focus('a')
    act(() => screen.getByText('Out').focus())
    expect(document.querySelector('[data-held]')).toBeNull()
    // …and from another tile than the one held.
    focus('a')
    press(' ')
    act(() => screen.getByLabelText('b').focus())
    act(() => screen.getByText('Out').focus())
    expect(document.querySelector('[data-held]')).toBeNull()
  })
})

it('the keys wait while the pointer has a tile', () => {
  render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} />)
  focus('b')
  fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
  press(' ')
  act(() => void vi.advanceTimersByTime(500))
  press(' ', 'Delete')
  expect([document.querySelector('[data-held]'), shown()]).toEqual([null, ['b']])
  act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
  press(' ')
  expect(tile('b').dataset.held).toBe('true')
})

describe('the focus, when its tile goes', () => {
  const start = [at('a', 0, 0), at('b', 1, 0), at('c', 2, 0), at('d', 0, 2)]
  const remove = (key: string) => {
    const x = tile(key).querySelector('[data-kind="remove"]') as HTMLElement
    act(() => x.focus())
    fireEvent.click(x)
  }

  it('is on the one that took its place: by Delete, by ✕, by the app', () => {
    render(<Grid start={start} />)
    focus('a')
    press('Delete')
    expect(focused()).toBe('b')
    remove('b')
    expect(focused()).toBe('c')
    setItems([at('e', 1, 0), at('d', 0, 2)])
    expect(focused()).toBe('e')
  })

  it('is on the one before when it was the last, and on the page the grid steps back to', () => {
    render(<Grid start={start} />)
    focus('c')
    press('Delete')
    expect(focused()).toBe('b')
    press(' ', 'PageDown', 'ArrowRight', ' ') // to page 2, beside d
    press('Home', 'Delete')
    expect([shown(), focused()]).toEqual([['b'], 'b'])
    press('Delete')
    expect([shown(), focused()]).toEqual([['a'], 'a'])
    press('Backspace')
    expect([shown(), focused()]).toEqual([[], 'BODY'])
  })

  it('stays put until the app has removed it', () => {
    render(<Grid start={start} onRemove={() => {}} />)
    focus('a')
    press('Delete')
    act(() => void vi.advanceTimersByTime(100))
    expect(focused()).toBe('a')
    setItems(start.slice(1))
    expect(focused()).toBe('b')
  })

  it('comes back to a tile the mouse has dragged, however quickly', () => {
    render(<Grid start={start} />)
    focus('a')
    fireEvent.pointerDown(tile('a'), { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
    act(() => void fireEvent.pointerMove(window, { clientX: 90, clientY: 90, pointerId: 1 }))
    expect(focused()).toBe('BODY')
    act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
    expect([focused(), onChange.mock.lastCall?.[0].a]).toEqual(['a', [1, 1, 1, 1]])
  })

  it('is not brought to the grid from elsewhere, nor by a mouse that pressed ✕', () => {
    render(
      <>
        <Grid start={start} />
        <button type="button">Out</button>
      </>,
    )
    focus('a')
    act(() => screen.getByText('Out').focus())
    setItems(start.slice(1))
    expect(focused()).toBe('BUTTON')
    act(() => (document.activeElement as HTMLElement).blur())
    act(() => void fireEvent.pointerMove(tile('b')))
    const matches = vi.spyOn(HTMLElement.prototype, 'matches').mockReturnValue(false) // no :focus-visible
    remove('b')
    matches.mockRestore()
    expect([shown(), focused()]).toEqual([['c'], 'BODY'])
  })
})
