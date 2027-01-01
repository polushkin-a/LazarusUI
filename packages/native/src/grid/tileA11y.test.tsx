import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { AccessibilityInfo } from 'react-native'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type Box, type CollisionRules, getTheme, maxSize, previewMove } from '@unspoken/vessel-ui-core'
import { PSEUDO } from '../../../core/test/pseudo'
import { VesselProvider } from '../theme/VesselProvider'
import { GridView, type GridViewProps } from './GridView'
import type { GridItem } from './types'
import { usePager } from './usePager'

vi.mock('react-native-reanimated', async () => {
  // @ts-expect-error reanimated ships its mock without types
  const ns = (await import('react-native-reanimated/lib/module/mock.js')) as { default?: Record<string, unknown> }
  const m = (ns.default ?? ns) as Record<string, unknown>
  return { ...m, default: m.default ?? m }
})

// react-native-web keeps the screen-reader actions off the DOM: keep what each tile was last given.
type TileProps = {
  accessibilityActions?: { name: string; label?: string }[]
  onAccessibilityAction?: (e: { nativeEvent: { actionName: string } }) => void
}
const given = vi.hoisted(() => new Map<string, unknown>())
vi.mock('./tileA11y', async (original) => {
  const real = await original<typeof import('./tileA11y')>()
  return {
    tileA11y: (o: Parameters<typeof real.tileA11y>[0]) => {
      const p = real.tileA11y(o)
      given.set(o.item.key, p)
      return p
    },
  }
})

const t = getTheme('palenight', 'dark')
const ITEMS: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 1, h: 1 },
  { key: 'b', x: 1, y: 0, w: 1, h: 1, locked: true },
  { key: 'c', x: 0, y: 4, w: 1, h: 1 },
]

const said = vi.fn()
beforeEach(() => {
  said.mockClear()
  vi.spyOn(AccessibilityInfo, 'announceForAccessibility').mockImplementation(said)
})

let layout: GridItem[] = []
function Host({ rules, onCommit, ...props }: Partial<GridViewProps<GridItem>> & { rules?: CollisionRules<GridItem> }) {
  const [items, setItems] = useState(ITEMS)
  layout = items
  const editing = props.editing ?? true
  const pager = usePager({ items, rows: 4, landscape: false, editing, stride: 400 })
  return (
    <GridView
      t={t}
      items={items}
      pager={pager}
      cols={4}
      rows={4}
      cell={74}
      allowedSizes={() => [
        [1, 1],
        [2, 1],
        [1, 2],
      ]}
      rules={rules}
      onCommit={(key: string, box: Box) => {
        if (onCommit) return onCommit(key, box)
        setItems(previewMove(items, key, box, 4, 4, rules).layout)
      }}
      onRemove={(key) => setItems(items.filter((i) => i.key !== key))}
      renderTile={(i) => <span>{`tile ${i.key}`}</span>}
      {...props}
      editing={editing}
    />
  )
}

const tile = (name: string | RegExp) => screen.getByRole('button', { name })
const props = (el: Element) => {
  const key = /tile (\w)/.exec(el.textContent ?? '')?.[1] ?? ''
  return given.get(key) as TileProps
}
const act1 = (name: string | RegExp, actionName: string) =>
  act(() => props(tile(name)).onAccessibilityAction?.({ nativeEvent: { actionName } }))
const box = (key: string) => {
  const w = layout.find((i) => i.key === key) as GridItem
  return [w.x, w.y, w.w, w.h]
}

describe('a tile without gestures, editing', () => {
  it('moves by actions past what is in the way, and says where it is', () => {
    render(<Host />)
    act1(/^a,/, 'moveRight') // b is locked at column 2
    expect(box('a')).toEqual([2, 0, 1, 1])
    expect(said).toHaveBeenLastCalledWith('Column 3, row 1, page 1')
    act1(/^a,/, 'moveDown')
    expect(box('a')).toEqual([2, 1, 1, 1])
    act1(/^a,/, 'moveUp')
    act1(/^a,/, 'moveUp')
    expect(said).toHaveBeenLastCalledWith('No room')
    expect(box('a')).toEqual([2, 0, 1, 1])
  })

  it('goes to another page and the grid follows it there', () => {
    render(<Host />)
    act1(/^a,/, 'nextPage')
    expect(Math.floor((box('a')[1] ?? 0) / 4)).toBe(1)
    expect(tile(/^a,/)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /^b,/ })).toBeNull() // b stayed on page 1, now a still neighbour
    act1(/^a,/, 'previousPage')
    expect(box('a')).toEqual([0, 0, 1, 1])
  })

  it('waits while an edit is in flight', () => {
    const onCommit = vi.fn()
    const onRemove = vi.fn()
    render(<Host busy={{ key: 'zz', box: { x: 3, y: 3, w: 1, h: 1 } }} onCommit={onCommit} onRemove={onRemove} />)
    act1(/^a,/, 'moveDown')
    fireEvent.keyDown(tile(/^a,/), { key: 'Delete' })
    expect(onCommit).not.toHaveBeenCalled()
    expect(onRemove).not.toHaveBeenCalled()
  })

  it('a size the rules refuse is no room, not a commit', () => {
    const onCommit = vi.fn()
    render(<Host rules={{ custom: [maxSize(1, 1)] }} onCommit={onCommit} />)
    act1(/^a,/, 'taller')
    expect(onCommit).not.toHaveBeenCalled()
    expect(said).toHaveBeenLastCalledWith('No room')
  })

  it('resizes from either side, turns, and removes', () => {
    render(<Host canRotate={() => true} />)
    act1(/^a,/, 'moveDown')
    act1(/^a,/, 'wider')
    expect(box('a')).toEqual([0, 1, 2, 1])
    expect(said).toHaveBeenLastCalledWith('2×1')
    act1(/^a,/, 'rotate')
    expect(box('a')).toEqual([0, 1, 1, 2])
    act1(/^a,/, 'shorter')
    expect(box('a')).toEqual([0, 1, 1, 1])
    for (let i = 0; i < 3; i++) act1(/^a,/, 'moveRight')
    act1(/^a,/, 'wider') // against the right edge: grows to the left
    expect(box('a')).toEqual([2, 1, 2, 1])
    act1(/^a,/, 'narrower')
    act1(/^a,/, 'taller')
    expect(box('a')).toEqual([2, 1, 1, 2])
    act1(/^a,/, 'remove')
    expect(layout.map((i) => i.key)).toEqual(['b', 'c'])
  })

  it('follows the rules, and an owner that refuses', () => {
    const { unmount } = render(<Host rules={{ custom: [maxSize(1, 1)] }} />)
    act1(/^a,/, 'wider')
    expect(box('a')).toEqual([0, 0, 1, 1])
    expect(said).toHaveBeenLastCalledWith('No room')
    unmount()
    render(<Host onCommit={() => false} />)
    act1(/^a,/, 'moveDown')
    expect(said).toHaveBeenLastCalledWith('No room')
  })

  it('offers only what the tile can do: a locked one is selected, nothing more', () => {
    const onSelect = vi.fn()
    render(<Host onSelect={onSelect} selectedKey="b" allowedSizes={() => [[1, 1]]} onRemove={undefined} />)
    const names = (n: RegExp) => props(tile(n)).accessibilityActions?.map((a) => a.name)
    expect(names(/^b,/)).toEqual(['activate'])
    expect(names(/^a,/)).toEqual([
      'activate',
      'moveLeft',
      'moveRight',
      'moveUp',
      'moveDown',
      'nextPage',
      'previousPage',
    ])
    act1(/^b,/, 'moveDown')
    expect(box('b')).toEqual([1, 0, 1, 1])
    act1(/^b,/, 'activate')
    expect(onSelect).toHaveBeenCalledWith('b')
    expect(tile(/^b,/).getAttribute('aria-pressed')).toBe('true')
  })

  it('takes the same from a keyboard', () => {
    const onSelect = vi.fn()
    render(<Host onSelect={onSelect} />)
    const key = (k: string, o: object = {}) => fireEvent.keyDown(tile(/^a,/), { key: k, ...o })
    key('ArrowDown')
    expect(box('a')).toEqual([0, 1, 1, 1])
    key('ArrowRight', { shiftKey: true })
    expect(box('a')).toEqual([0, 1, 2, 1])
    key('ArrowDown', { ctrlKey: true })
    key('x')
    expect(box('a')).toEqual([0, 1, 2, 1])
    key('Enter')
    expect(onSelect).toHaveBeenCalledWith('a')
    fireEvent.keyDown(screen.getByText('tile a'), { key: 'ArrowDown' }) // a control inside the tile keeps its keys
    expect(box('a')).toEqual([0, 1, 2, 1])
    key('Enter', { repeat: true })
    key('Delete', { repeat: true }) // held down since another tile was removed
    expect([onSelect.mock.calls.length, layout.length]).toEqual([1, 3])
    key('ArrowDown', { repeat: true }) // a move goes on
    expect(box('a')).toEqual([0, 2, 2, 1])
    key('Delete')
    expect(layout.map((i) => i.key)).toEqual(['b', 'c'])
  })

  it('speaks the language of the provider, every action of it', () => {
    const view = (editing: boolean) => (
      <VesselProvider theme={t} labels={PSEUDO}>
        <Host editing={editing} canRotate={() => true} onActivate={() => {}} canDouble={() => true} />
      </VesselProvider>
    )
    const actions = () => (given.get('a') as TileProps).accessibilityActions ?? []
    const { rerender } = render(view(true))
    expect(tile('[grid.tile a 1×1]')).toBeTruthy()
    const spoken = actions().filter((a) => a.name !== 'activate')
    expect(spoken).toHaveLength(12)
    act1('[grid.tile a 1×1]', 'moveUp')
    expect(said).toHaveBeenLastCalledWith('[grid.noRoom]')
    act1('[grid.tile a 1×1]', 'moveDown')
    expect(said).toHaveBeenLastCalledWith('[grid.at 1 2 1]')
    rerender(view(false))
    spoken.push(...actions().filter((a) => a.name !== 'activate'))
    expect(spoken.map((a) => a.name)).toEqual(expect.arrayContaining(['longPress', 'doubleTap']))
    for (const a of spoken) expect(a.label).toBe(`[grid.${a.name}]`)
  })

  it('speaks the given language', () => {
    render(
      <Host
        labels={{ tile: (k, s) => `Плитка ${k} ${s}`, moveDown: 'Вниз', at: (c, r) => `Столбец ${c}, ряд ${r}` }}
      />,
    )
    expect(props(tile('Плитка a 1×1')).accessibilityActions?.find((a) => a.name === 'moveDown')?.label).toBe('Вниз')
    act1('Плитка a 1×1', 'moveDown')
    expect(said).toHaveBeenLastCalledWith('Столбец 1, ряд 2')
  })
})

describe('a tile without gestures, in view mode', () => {
  it('that takes taps is a button named by its own text; the others are left alone', () => {
    const onActivate = vi.fn()
    render(<Host editing={false} onActivate={onActivate} canActivate={(i) => i.key === 'a'} canDouble={() => true} />)
    expect(screen.getAllByRole('button')).toHaveLength(1)
    const names = props(tile('tile a')).accessibilityActions?.map((a) => a.name)
    expect(names).toEqual(['activate', 'longPress', 'doubleTap'])
    fireEvent.keyDown(tile('tile a'), { key: 'Enter' })
    act1('tile a', 'longPress')
    act1('tile a', 'doubleTap')
    act1('tile a', 'moveDown') // an editing action
    expect(onActivate.mock.calls.map(([, ...rest]) => rest)).toEqual([[false], [true], [false, true]])
    expect(box('a')).toEqual([0, 0, 1, 1])
  })

  it('a held key goes down and up', () => {
    const onPressHold = vi.fn()
    render(<Host editing={false} onPressHold={onPressHold} canPressHold={(i) => i.key === 'a'} />)
    act1('tile a', 'activate')
    expect(onPressHold.mock.calls.map(([, down]) => down)).toEqual([true, false])
  })
})

it('while it is edited a tile’s own controls are out of reach of Tab too, but in a live one', () => {
  const props = {
    liveTile: (i: GridItem) => i.key === 'a',
    renderTile: (i: GridItem) => <button type="button">{i.key}</button>,
  }
  const { rerender } = render(<Host {...props} />)
  const reached = () => ['a', 'b'].map((name) => !screen.getByText(name).closest('[inert]'))
  expect(reached()).toEqual([true, false])
  rerender(<Host {...props} editing={false} />)
  expect(reached()).toEqual([true, true])
})
