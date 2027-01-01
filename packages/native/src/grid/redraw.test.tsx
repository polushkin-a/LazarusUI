import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { getTheme } from '@unspoken/vessel-ui-core'
import { GridView, type GridViewProps } from './GridView'
import type { GridItem } from './types'
import { usePager } from './usePager'

// Every render of a tile's chrome and gestures, by its key.
const slots = vi.hoisted(() => [] as string[])
vi.mock('./DraggableTile', async (original) => {
  const real = await original<typeof import('./DraggableTile')>()
  return {
    DraggableTile: (p: Parameters<typeof real.DraggableTile>[0]) => {
      slots.push(p.p.key)
      return real.DraggableTile(p)
    },
  }
})
vi.mock('react-native-reanimated', async () => {
  const { useRef } = await import('react')
  // @ts-expect-error reanimated ships its mock without types
  const ns = (await import('react-native-reanimated/lib/module/mock.js')) as { default?: Record<string, unknown> }
  const m = (ns.default ?? ns) as Record<string, unknown>
  // shared values last across renders, as on a device
  const useSharedValue = <V,>(value: V) => useRef({ value }).current
  const useDerivedValue = (value: () => unknown) => useSharedValue(value())
  return { ...m, default: m.default ?? m, useSharedValue, useDerivedValue }
})
vi.mock('react-native-gesture-handler', () => {
  const chain: unknown = new Proxy({}, { get: (_, k) => (k === 'then' ? undefined : () => chain) })
  return {
    Gesture: new Proxy({}, { get: () => () => chain }),
    GestureDetector: ({ children }: { children: unknown }) => children,
  }
})

const t = getTheme('palenight', 'dark')
const ITEMS: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1 },
  { key: 'c', x: 0, y: 1, w: 1, h: 1 },
]
const drawn: string[] = []
const renderTile = (w: GridItem) => {
  drawn.push(w.key)
  return null
}
const take = (from: string[]) => [...new Set(from.splice(0))].sort().join('')

function Live({ items = ITEMS, rows = 4, ...props }: Partial<GridViewProps<GridItem>>) {
  const pager = usePager({ items, rows, landscape: false, editing: true, stride: 400 })
  // the callbacks are new functions on every render, as an app writes them
  return (
    <GridView
      t={t}
      items={items}
      pager={pager}
      cols={4}
      rows={rows}
      cell={80}
      editing
      allowedSizes={() => [
        [1, 1],
        [2, 1],
      ]}
      onCommit={() => true}
      onSelect={() => {}}
      onActivate={() => {}}
      renderTile={renderTile}
      {...props}
    />
  )
}

describe('GridView redraws', () => {
  it('a parent render draws nothing again: not the content, not the chrome and gestures', () => {
    const r = render(<Live />)
    expect(take(slots)).toBe('abc')
    expect(take(drawn)).toBe('abc')
    r.rerender(<Live />)
    r.rerender(<Live items={ITEMS.map((w) => ({ ...w }))} />)
    expect(take(slots)).toBe('')
    expect(take(drawn)).toBe('')
  })

  it('a changed item draws itself, a selection only the chrome of its tile', () => {
    const r = render(<Live />)
    take(slots)
    take(drawn)
    r.rerender(<Live items={ITEMS.map((w) => (w.key === 'b' ? { ...w, x: 2 } : w))} />)
    expect(take(slots)).toBe('b')
    expect(take(drawn)).toBe('b')
    r.rerender(<Live items={ITEMS.map((w) => (w.key === 'b' ? { ...w, x: 2 } : w))} selectedKey="a" />)
    expect(take(slots)).toBe('a')
    expect(take(drawn)).toBe('')
  })

  it('the next page follows a change of the rows alone: its tiles count theirs from its first', () => {
    const items = [...ITEMS, { key: 'd', x: 0, y: 4, w: 1, h: 1 }]
    const tile = (w: GridItem) => <p>{w.key}</p>
    const r = render(<Live items={items} renderTile={tile} />)
    const top = () => (screen.getByText('d').parentElement as HTMLElement).style.top
    expect(top()).toBe('0px')
    r.rerender(<Live items={items} rows={3} renderTile={tile} />)
    expect(top()).toBe('96px')
  })

  it('a tile that was not drawn again still calls the latest callback and sees the latest layout', () => {
    const before = vi.fn()
    const after = vi.fn(() => true)
    const r = render(<Live onCommit={before} />)
    r.rerender(<Live onCommit={after} />)
    take(slots)
    fireEvent.keyDown(screen.getByRole('button', { name: /^c,/ }), { key: 'ArrowRight' })
    expect(before).not.toHaveBeenCalled()
    expect(after).toHaveBeenCalledWith('c', { x: 1, y: 1, w: 1, h: 1 })
    r.rerender(<Live onCommit={after} rules={{ custom: [() => false] }} />)
    after.mockClear()
    fireEvent.keyDown(screen.getByRole('button', { name: /^c,/ }), { key: 'ArrowRight' })
    expect(after).not.toHaveBeenCalled()
  })
})
