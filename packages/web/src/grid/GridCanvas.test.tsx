import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { GridCanvas } from './GridCanvas'
import type { GridItem } from './types'

const ITEMS: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1 },
  { key: 'c', x: 3, y: 1, w: 1, h: 1, locked: true },
]

let setOutside: (n: GridItem[]) => void = () => {}
function Grid(props: { onChange?: (n: GridItem[]) => void; onRemove?: (k: string) => void }) {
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
      renderTile={(w) => <span>{w.key}</span>}
    />
  )
}

const tile = (key: string) => screen.getByRole('button', { name: new RegExp(`^${key},`) })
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
    expect(a.getAttribute('aria-pressed')).toBe('true')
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

  it('keyboard focus shows the tile’s edit affordances, as hover does', () => {
    render(<Grid onRemove={() => {}} />)
    const a = tile('a')
    expect(screen.queryByRole('button', { name: 'Remove' })).toBeNull()
    act(() => a.focus())
    expect(screen.getByRole('button', { name: 'Remove' })).toBeTruthy()
  })
})
