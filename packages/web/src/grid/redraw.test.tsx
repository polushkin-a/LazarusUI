import { act, fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { GridCanvas } from './GridCanvas'
import type { GridItem } from './types'

const ITEMS: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1 },
  { key: 'c', x: 3, y: 1, w: 1, h: 1 },
]
const tile = (key: string) => screen.getByRole('group', { name: new RegExp(`^${key},`) })

describe('GridCanvas redraws', () => {
  const count = () => {
    const drawn: string[] = []
    const renderTile = (w: GridItem) => {
      drawn.push(w.key)
      return <span>{w.key}</span>
    }
    return { renderTile, take: () => drawn.splice(0).sort().join('') }
  }
  function Live({ renderTile, items }: { renderTile: (w: GridItem) => React.ReactNode; items: GridItem[] }) {
    return (
      <GridCanvas
        items={items}
        onChange={() => {}}
        cell={80}
        cols={4}
        rows={2}
        page={0}
        onPageChange={() => {}}
        maxPage={0}
        allowedSizes={() => [[1, 1]]}
        renderTile={renderTile}
      />
    )
  }

  it('a parent render draws no tile again, a changed item only itself, a new renderTile all of them', () => {
    const { renderTile, take } = count()
    const r = render(<Live renderTile={renderTile} items={ITEMS} />)
    expect(take()).toBe('abc')
    r.rerender(<Live renderTile={renderTile} items={ITEMS} />)
    r.rerender(<Live renderTile={renderTile} items={ITEMS.map((w) => ({ ...w }))} />)
    expect(take()).toBe('')
    r.rerender(<Live renderTile={renderTile} items={ITEMS.map((w) => (w.key === 'b' ? { ...w, x: 2 } : w))} />)
    expect(take()).toBe('b')
    r.rerender(<Live renderTile={(w) => renderTile(w)} items={ITEMS} />)
    expect(take()).toBe('abc')
  })

  it('the pointer crossing from tile to tile draws those two', () => {
    const { renderTile, take } = count()
    render(<Live renderTile={renderTile} items={ITEMS} />)
    act(() => void fireEvent.pointerMove(tile('a')))
    take()
    act(() => void fireEvent.pointerMove(tile('b')))
    expect(take()).toBe('ab')
  })
})
