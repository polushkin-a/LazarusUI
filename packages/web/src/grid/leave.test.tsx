// A tile that is held while its page changes: carried to another one and put back, let go before the app has saved it,
// or taken away under the hand.
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { CollisionRules } from '@unspoken/vessel-ui-core'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { GridCanvas } from './GridCanvas'
import type { GridItem } from './types'

const at = (key: string, x: number, y: number): GridItem => ({ key, x, y, w: 1, h: 1 })
const onPageChange = vi.fn()
let setItems: (n: GridItem[]) => void
/** `saves`: how the app takes a drop; at once unless told otherwise. */
function Grid({ start, defaultPage, saves }: { start: GridItem[]; defaultPage?: number; saves?: () => Promise<void> }) {
  const [items, set] = useState(start)
  setItems = set
  return (
    <GridCanvas
      items={items}
      onChange={(n) => (saves ? void saves().then(() => set(n)) : set(n))}
      cell={80}
      gap={0}
      cols={4}
      rows={2}
      defaultPage={defaultPage}
      onPageChange={onPageChange}
      allowedSizes={() => []}
      renderTile={(w) => w.key}
    />
  )
}
const shown = () => [...document.querySelectorAll<HTMLElement>('[data-key]')].map((e) => e.dataset.key)
const tile = (key: string) => document.querySelector<HTMLElement>(`[data-key="${key}"]`) as HTMLElement
const press = (key: string) => act(() => void fireEvent.keyDown(document.activeElement as Element, { key }))

beforeEach(() => {
  onPageChange.mockClear()
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 320, 160))
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})
const lift = (key: string) => {
  vi.useFakeTimers()
  fireEvent.pointerDown(tile(key), { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
  act(() => void vi.advanceTimersByTime(600))
}
/** Past the right edge until the page turns. */
const carryOn = () => {
  act(() => void fireEvent.pointerMove(window, { pointerId: 1, clientX: 400, clientY: 10 }))
  act(() => void vi.advanceTimersByTime(300))
}

describe('a tile carried to another page and not dropped there', () => {
  it('by the pointer: Esc shows the page it is back on', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} />)
    lift('b')
    carryOn()
    expect(shown()).toEqual([])
    act(() => void fireEvent.keyDown(window, { key: 'Escape' }))
    expect(shown()).toEqual(['a', 'b'])
    expect(onPageChange.mock.calls).toEqual([[1], [0]])
  })

  it('by the pointer: a drop there keeps that page', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} />)
    lift('b')
    carryOn()
    act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
    expect(shown()).toEqual(['b'])
    expect(onPageChange.mock.calls).toEqual([[1]])
  })

  it('by the keyboard: Esc shows its page, and the focus is on it again', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} />)
    act(() => tile('b').focus())
    press(' ')
    press('PageDown')
    expect(shown()).toEqual(['b'])
    press('Escape')
    expect(shown()).toEqual(['a', 'b'])
    expect(document.activeElement).toBe(tile('b'))
  })

  it('by the keyboard: focus that leaves the grid is not called back', () => {
    render(
      <>
        <Grid start={[at('a', 0, 0), at('b', 1, 0)]} />
        <button type="button">Out</button>
      </>,
    )
    act(() => tile('b').focus())
    press(' ')
    press('PageDown')
    act(() => screen.getByText('Out').focus())
    expect(shown()).toEqual(['a', 'b'])
    expect(document.activeElement).toBe(screen.getByText('Out'))
  })
})

describe('a tile dropped by the keyboard on another page, saved later', () => {
  const start = async () => {
    let saved = () => {}
    render(
      <>
        <Grid start={[at('a', 0, 0), at('b', 1, 0)]} saves={() => new Promise((r) => (saved = r))} />
        <button type="button">Out</button>
      </>,
    )
    act(() => tile('b').focus())
    press(' ')
    press('PageDown')
    press(' ')
    expect(shown()).toEqual([])
    return () => act(async () => saved())
  }

  it('has the focus when it gets there', async () => {
    const save = await start()
    await save()
    expect(document.activeElement).toBe(tile('b'))
  })

  it('does not take it from what the user went on to', async () => {
    const save = await start()
    act(() => screen.getByText('Out').focus())
    await save()
    expect(shown()).toEqual(['b'])
    expect(document.activeElement).toBe(screen.getByText('Out'))
  })
})

it('the last tile of a page taken away under the pointer: the grid steps back', () => {
  render(<Grid start={[at('a', 0, 0), at('b', 0, 2)]} defaultPage={1} />)
  lift('b')
  act(() => setItems([at('a', 0, 0)]))
  expect(shown()).toEqual(['a'])
  act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
  expect(shown()).toEqual(['a'])
})

it('a tile taken away while it waits at the edge turns no page, nor does moving on without it', () => {
  render(<Grid start={[at('a', 0, 0), at('b', 1, 0), at('c', 0, 2)]} />)
  lift('b')
  act(() => void fireEvent.pointerMove(window, { pointerId: 1, clientX: 400, clientY: 10 }))
  act(() => setItems([at('a', 0, 0), at('c', 0, 2)]))
  act(() => void vi.advanceTimersByTime(2000))
  act(() => void fireEvent.pointerMove(window, { pointerId: 1, clientX: 410, clientY: 12 }))
  act(() => void vi.advanceTimersByTime(2000))
  expect([shown(), onPageChange.mock.calls]).toEqual([['a'], []])
  act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
})

it('rules that change under a still pointer: the preview and the drop go by the new ones', () => {
  const onChange = vi.fn()
  const items = [at('a', 0, 0), at('b', 2, 0)]
  const grid = (rules?: CollisionRules<GridItem>) => (
    <GridCanvas
      items={items}
      onChange={onChange}
      cell={80}
      gap={0}
      cols={4}
      rows={2}
      rules={rules}
      allowedSizes={() => []}
      renderTile={(w) => w.key}
    />
  )
  const { rerender } = render(grid())
  lift('a')
  act(() => void fireEvent.pointerMove(window, { pointerId: 1, clientX: 170, clientY: 10 }))
  const refused = () => document.querySelector('.vsl-grid-drag__tile')?.hasAttribute('data-invalid')
  const before = refused()
  rerender(grid({ push: false, swap: false }))
  expect([before, refused()]).toEqual([false, true])
  act(() => void fireEvent.pointerUp(window, { pointerId: 1 }))
  expect(onChange).not.toHaveBeenCalled()
})
