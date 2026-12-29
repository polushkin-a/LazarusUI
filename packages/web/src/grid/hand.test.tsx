// The grid by the mouse: what a click, a hold, a drag past an edge and the buttons on a tile do, one by one.
import { act, createEvent, fireEvent, render } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RangeSlider } from '../components/rangeslider'
import { GridCanvas, type GridCanvasProps } from './GridCanvas'
import type { GridItem } from './types'

const at = (key: string, x: number, y: number, more: Partial<GridItem> = {}): GridItem => ({
  ...{ key, x, y, w: 1, h: 1 },
  ...more,
})
const [onChange, onDrag, onSelect, onPageChange] = [vi.fn(), vi.fn(), vi.fn(), vi.fn()]
type More = Partial<GridCanvasProps<GridItem>>
let setItems: (n: GridItem[]) => void
let give: (p: More) => void
/** 4 × 2 cells of 80 px, at 0,0. */
function Grid({ start, ...props }: { start: GridItem[] } & More) {
  const [items, set] = useState(start)
  const [more, setMore] = useState<More>({})
  setItems = (n) => act(() => set(n))
  give = (p) => act(() => setMore(p))
  return (
    <GridCanvas
      items={items}
      onChange={(n) => {
        onChange(Object.fromEntries(n.map((w) => [w.key, [w.x, w.y, w.w, w.h]])))
        set(n)
      }}
      {...{ onSelect, onPageChange }}
      onDragActiveChange={onDrag}
      cell={80}
      gap={0}
      cols={4}
      rows={2}
      allowedSizes={() => [
        [1, 1],
        [2, 1],
      ]}
      renderTile={(w) => <i>{w.key}</i>}
      {...props}
      {...more}
    />
  )
}
const tile = (key: string) => document.querySelector(`[data-key="${key}"]`) as HTMLElement
const area = () => document.querySelector('.vsl-grid-canvas') as HTMLElement
const button = (name: string) => document.querySelector(`button[aria-label="${name}"]`) as HTMLElement
const ghost = () => document.querySelector('.vsl-grid-canvas__placed')?.textContent
const size = (w: number, h: number) =>
  vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, w, h))

const press = (key: string, more = {}) =>
  fireEvent.pointerDown(tile(key), { ...{ button: 0, clientX: 10, clientY: 10, pointerId: 1 }, ...more })
/** In steps, so that a page turned by one timer is there for the next. */
const wait = (ms: number) => {
  for (let i = 0; i < ms; i += 50) act(() => void vi.advanceTimersByTime(50))
}
const to = (clientX: number, clientY = 10, pointerId = 1) =>
  act(() => void fireEvent.pointerMove(window, { clientX, clientY, pointerId }))
const up = (pointerId = 1) => act(() => void fireEvent.pointerUp(window, { pointerId }))
const lift = (key: string) => {
  press(key)
  wait(500)
}

beforeEach(() => {
  for (const f of [onChange, onDrag, onSelect, onPageChange]) f.mockClear()
  vi.useFakeTimers()
  size(320, 160)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('a press', () => {
  it('let go at once selects, a hand that shakes a little too', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} />)
    press('a')
    to(14, 14)
    up()
    wait(1000)
    expect([onSelect.mock.calls, onDrag.mock.calls]).toEqual([[['a']], []])
  })

  it('is not ended or moved by another pointer', () => {
    render(<Grid start={[at('a', 0, 0)]} />)
    press('a')
    to(200, 10, 2)
    up(2)
    act(() => void fireEvent.pointerCancel(window, { pointerId: 2 }))
    expect([onSelect.mock.calls, onDrag.mock.calls]).toEqual([[], []])
    wait(500)
    expect(onDrag.mock.calls).toEqual([[true, 'a']])
  })

  it('taken over by the browser neither selects nor lifts', () => {
    render(<Grid start={[at('a', 0, 0)]} />)
    press('a')
    act(() => void fireEvent.pointerCancel(window, { pointerId: 1 }))
    wait(1000)
    up()
    expect([onSelect.mock.calls, onDrag.mock.calls]).toEqual([[], []])
  })

  it('of a locked tile selects and never lifts; of another button does nothing', () => {
    render(<Grid start={[at('a', 0, 0, { locked: true })]} />)
    press('a', { button: 2 })
    expect(onSelect).not.toHaveBeenCalled()
    lift('a')
    to(200)
    up()
    expect([onSelect.mock.calls, onDrag.mock.calls, onChange.mock.calls]).toEqual([[['a']], [], []])
  })

  it('on an empty spot selects nothing, on a tile’s buttons leaves the selection', () => {
    render(<Grid start={[at('a', 0, 0)]} selectedKey="a" onRemove={() => {}} />)
    for (const el of [
      area(),
      ...area().querySelectorAll('.vsl-grid-canvas__guides, .vsl-grid-canvas__guide:first-child'),
    ])
      fireEvent.pointerDown(el, { button: 0 })
    expect(onSelect.mock.calls).toEqual([[null], [null], [null]])
    fireEvent.pointerDown(button('Remove tile'), { button: 0 })
    for (const pad of document.querySelectorAll('.vsl-grid-canvas__pad')) fireEvent.pointerDown(pad, { button: 0 })
    wait(1000)
    expect([onSelect.mock.calls.length, onDrag.mock.calls]).toEqual([3, []])
  })
})

describe('Ctrl + click', () => {
  const on = (platform: string) => vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
  const keys = (more: object) => {
    const onActivate = vi.fn()
    const { unmount } = render(<Grid start={[at('a', 0, 0)]} onActivate={onActivate} />)
    press('a', more)
    wait(1000)
    up()
    unmount()
    return [onActivate.mock.calls.map(([w]) => w.key), onDrag.mock.calls.length, onSelect.mock.calls.length]
  }
  it('activates the tile and does not select it', () => {
    on('Win32')
    expect(keys({ ctrlKey: true })).toEqual([['a'], 0, 0])
  })
  it('is ⌘ + click on a Mac, where Ctrl makes it a right click', () => {
    on('MacIntel')
    expect(keys({ metaKey: true })).toEqual([['a'], 0, 0])
    expect(keys({ ctrlKey: true })).toEqual([[], 0, 0])
  })
})

describe('a tile that changes between the press and the lift', () => {
  const start = [at('a', 0, 0), at('b', 1, 0)]
  it('is lifted from where it is now: let go there, it stays', () => {
    render(<Grid start={start} />)
    press('a')
    setItems([at('a', 2, 0), at('b', 1, 0)])
    wait(500)
    expect(onDrag.mock.calls).toEqual([[true, 'a']])
    up()
    expect(onChange).not.toHaveBeenCalled()
  })

  it.each([
    ['locked', [at('a', 0, 0, { locked: true })]],
    ['taken away', [at('b', 1, 0)]],
    ['left on another page', [at('a', 0, 2), at('b', 1, 0)]],
  ])('is not lifted when it was %s', (_, next) => {
    render(<Grid start={start} />)
    press('a')
    setItems(next)
    wait(500)
    to(200)
    up()
    expect([onDrag.mock.calls, onChange.mock.calls]).toEqual([[], []])
  })

  it('is not selected when it was taken away', () => {
    render(<Grid start={start} />)
    press('a')
    setItems([at('b', 1, 0)])
    up()
    expect(onSelect).not.toHaveBeenCalled()
  })
})

describe('a lifted tile', () => {
  it('goes as far as the pointer does on the screen, however the grid is scaled', () => {
    size(160, 80) // half its size
    render(<Grid start={[at('a', 0, 0)]} />)
    lift('a')
    to(10 + 80)
    const layer = document.querySelector('.vsl-grid-drag__box') as HTMLElement
    expect(layer.style.transform).toBe('translate(80px, 0px) scale(0.5)')
    up()
    expect(onChange.mock.calls).toEqual([[{ a: [2, 0, 1, 1] }]])
  })

  it('stays over its cell when the cells change size under it', () => {
    render(<Grid start={[at('a', 1, 0)]} />)
    lift('a')
    size(160, 80)
    give({ cell: 40 })
    const layer = document.querySelector('.vsl-grid-drag__box') as HTMLElement
    expect(layer.style.transform).toBe('translate(40px, 0px) scale(1)')
    up()
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps the browser’s menu away, and the app’s', () => {
    const onContextMenu = vi.fn()
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} onContextMenu={onContextMenu} />)
    lift('a')
    expect(fireEvent.contextMenu(tile('b'))).toBe(false)
    expect(onContextMenu).not.toHaveBeenCalled()
  })
})

describe('a drag held past an edge', () => {
  const start = [at('a', 0, 2), at('b', 0, 0), at('c', 0, 4)]
  const pages = () => onPageChange.mock.calls.map(([p]) => p)

  it('turns page after page, a while apart, up to the last', () => {
    render(<Grid start={start} defaultPage={1} maxPage={3} />)
    lift('a')
    to(400)
    wait(150)
    expect(pages()).toEqual([])
    wait(50)
    expect(pages()).toEqual([2])
    wait(650)
    expect(pages()).toEqual([2])
    wait(5000)
    expect(pages()).toEqual([2, 3])
  })

  it('turns back past the other edge, and not beyond the first', () => {
    render(<Grid start={start} defaultPage={1} />)
    lift('a')
    to(-20)
    wait(5000)
    expect(pages()).toEqual([0])
    up()
    expect(onChange.mock.calls).toEqual([[expect.objectContaining({ a: [0, 0, 1, 1] })]])
  })

  it('does not when it comes back in time, or goes on after one page', () => {
    render(<Grid start={start} defaultPage={1} maxPage={3} />)
    lift('a')
    to(400)
    wait(150)
    to(100)
    wait(5000)
    expect(pages()).toEqual([])
    to(400)
    wait(300)
    to(100) // in the pause after a page
    wait(5000)
    expect(pages()).toEqual([2])
  })

  it('up and down when the pages lie so, and not to the sides', () => {
    render(<Grid start={start} defaultPage={1} vertical />)
    lift('a')
    to(400, 100)
    wait(5000)
    expect(pages()).toEqual([])
    to(10, 200)
    wait(300)
    to(10, -20)
    wait(300 + 500)
    expect(pages().slice(0, 2)).toEqual([2, 1])
  })

  it('of the element that is given for it', () => {
    const frame = document.createElement('div')
    frame.getBoundingClientRect = () => new DOMRect(-100, -100, 600, 400)
    render(<Grid start={start} defaultPage={1} flipZone={() => frame} />)
    lift('a')
    to(400)
    wait(5000)
    expect(pages()).toEqual([])
    to(520)
    wait(300)
    expect(pages()).toEqual([2])
  })

  it('no more once the grid is gone', () => {
    const { unmount } = render(<Grid start={start} defaultPage={1} />)
    lift('a')
    to(400)
    unmount()
    wait(5000)
    expect(pages()).toEqual([])
  })
})

describe('the buttons on a tile', () => {
  const hover = (key: string) => act(() => void fireEvent.pointerMove(tile(key)))
  const pads = (key: string) => tile(key).querySelectorAll('.vsl-grid-canvas__pad')

  it('come with the pointer and go with it', () => {
    render(<Grid start={[at('a', 0, 0)]} onRemove={() => {}} />)
    hover('a')
    expect([button('Remove tile'), pads('a').length]).toEqual([expect.anything(), 4])
    fireEvent.pointerLeave(area())
    expect([button('Remove tile'), pads('a').length]).toEqual([null, 0])
  })

  it('✕ removes that tile', () => {
    const onRemove = vi.fn()
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} onRemove={onRemove} />)
    hover('b')
    fireEvent.click(button('Remove tile'))
    expect(onRemove.mock.calls).toEqual([['b']])
  })

  it('a pad opens into arrows: each shows what it would do, and does it', () => {
    render(<Grid start={[at('a', 0, 0)]} />)
    hover('a')
    fireEvent.pointerEnter(pads('a')[1] as Element) // the end edge: room there
    const grow = button('Grow one cell')
    expect((button('Shrink one cell') as HTMLButtonElement).disabled).toBe(true)
    fireEvent.pointerEnter(grow)
    expect(ghost()).toBe('2×1')
    fireEvent.pointerLeave(grow, { relatedTarget: tile('a') })
    expect(ghost()).toBeUndefined()
    fireEvent.pointerEnter(grow)
    fireEvent.click(grow)
    expect([ghost(), onChange.mock.calls]).toEqual([undefined, [[{ a: [0, 0, 2, 1] }]]])
    const shrink = button('Shrink one cell')
    fireEvent.pointerEnter(shrink)
    expect(ghost()).toBe('1×1')
    fireEvent.click(shrink)
    expect(onChange.mock.lastCall).toEqual([{ a: [0, 0, 1, 1] }])
  })

  it('↻ shows the turn and makes it; with no room for it, it says so and does nothing', () => {
    const canRotate = () => true
    const allowedSizes = (): [number, number][] => [
      [2, 1],
      [1, 2],
    ]
    render(<Grid start={[at('a', 0, 0, { w: 2 })]} {...{ canRotate, allowedSizes }} />)
    hover('a')
    fireEvent.pointerEnter(button('Rotate tile'))
    expect(ghost()).toBe('1×2')
    fireEvent.pointerLeave(button('Rotate tile'), { relatedTarget: tile('a') })
    expect(ghost()).toBeUndefined()
    fireEvent.click(button('Rotate tile'))
    expect(onChange.mock.calls).toEqual([[{ a: [0, 0, 1, 2] }]])
    setItems([at('a', 0, 1, { w: 2 }), ...[0, 1, 2, 3].map((x) => at(`l${x}`, x, 0, { locked: true }))])
    fireEvent.click(document.querySelector('[data-kind="rotate"]') as Element)
    expect(document.querySelector('[data-kind="rotate"]')?.getAttribute('aria-disabled')).toBe('true')
    expect(onChange).toHaveBeenCalledTimes(1)
  })

  it('a pad opens to the mouse on its way, to a finger by a press', () => {
    render(<Grid start={[at('a', 0, 0)]} />)
    hover('a')
    const pad = pads('a')[1] as Element
    fireEvent.pointerOver(pad, { pointerType: 'touch' })
    expect(button('Grow one cell')).toBeNull()
    fireEvent.click(pad)
    expect(button('Grow one cell')).not.toBeNull()
    fireEvent.pointerOver(pads('a')[0] as Element, { pointerType: 'mouse' }) // up: nothing to open there
    expect(button('Grow one cell')).not.toBeNull()
  })

  it('a field in a live tile keeps the press: it selects the tile and never lifts it', () => {
    const renderTile = () => [<input key="i" />, <button key="b" type="button" />]
    render(<Grid start={[at('a', 0, 0)]} liveTile={() => true} renderTile={renderTile} />)
    const down = (el: Element | null, more = {}) => {
      const e = createEvent.pointerDown(el as Element, { button: 0, clientX: 10, clientY: 10, pointerId: 1, ...more })
      fireEvent(el as Element, e)
      return e.defaultPrevented // then the browser gives no focus
    }
    expect(down(tile('a').querySelector('input'))).toBe(false)
    to(200)
    wait(1000)
    up()
    expect([onSelect.mock.calls, onDrag.mock.calls]).toEqual([[['a']], []])
    expect(down(tile('a').querySelector('button'))).toBe(true)
    to(200)
    expect(onDrag.mock.calls).toEqual([[true, 'a']])
  })

  it('a select whose list takes the release does not leave the grid waiting for it', () => {
    const start = [at('a', 0, 0), at('b', 1, 0)]
    render(<Grid start={start} liveTile={(w) => w.key === 'a'} renderTile={() => <select />} />)
    fireEvent.pointerDown(tile('a').querySelector('select') as Element, { button: 0, pointerId: 1 })
    press('b')
    up()
    expect(onSelect.mock.calls).toEqual([['b']])
  })

  it('a finger that scrolls the page from a field selects nothing', () => {
    render(<Grid start={[at('a', 0, 0)]} liveTile={() => true} renderTile={() => <input />} />)
    const input = tile('a').querySelector('input') as Element
    fireEvent.pointerDown(input, { button: 0, clientX: 10, clientY: 10, pointerId: 1, pointerType: 'touch' })
    to(10, 40)
    act(() => void fireEvent.pointerCancel(window, { pointerId: 1 }))
    wait(1000)
    up()
    expect([onSelect.mock.calls, onDrag.mock.calls]).toEqual([[], []])
  })

  it('…and so does the track of a range slider; an editor around the grid is no field of a tile', () => {
    const renderTile = () => <RangeSlider defaultValue={[20, 60]} />
    render(
      <div contentEditable suppressContentEditableWarning>
        <Grid start={[at('a', 0, 0), at('b', 1, 0)]} liveTile={(w) => w.key === 'a'} renderTile={renderTile} />
      </div>,
    )
    const track = tile('a').querySelector('.vsl-range__track') as Element
    fireEvent.pointerDown(track, { button: 0, clientX: 10, clientY: 10, pointerId: 1 })
    to(200)
    wait(1000)
    up()
    expect(onDrag).not.toHaveBeenCalled()
    lift('b')
    expect(onDrag.mock.calls).toEqual([[true, 'b']])
  })

  it('a live tile keeps its own content’s clicks; any other one’s content is covered', () => {
    render(<Grid start={[at('a', 0, 0), at('b', 1, 0)]} liveTile={(w) => w.key === 'a'} />)
    const covered = (key: string) => !!tile(key).querySelector('.vsl-grid-canvas__content i')
    expect([covered('a'), covered('b')]).toEqual([false, true])
  })

  it('…from the keyboard as well: its controls are inert, also ones that come later, and its text is not', async () => {
    const content = (more: boolean) => (w: GridItem) => (
      <p>
        {w.key}
        <a href="/x">Open</a>
        <span role="slider" tabIndex={0} aria-valuenow={1} />
        {more && <button type="button">Later</button>}
      </p>
    )
    const props = { start: [at('a', 0, 0), at('b', 1, 0)], liveTile: (w: GridItem) => w.key === 'a' }
    render(<Grid {...props} renderTile={content(false)} />)
    const inert = (key: string) => [...tile(key).querySelectorAll('[inert]')].map((el) => el.tagName)
    expect([inert('a'), inert('b')]).toEqual([[], ['A', 'SPAN']])
    give({ renderTile: content(true) })
    await act(async () => {})
    expect([inert('a'), inert('b')]).toEqual([[], ['A', 'SPAN', 'BUTTON']])
  })
})

it('a right click tells the tile, the cell and the place; with no one to tell, the browser’s menu comes', () => {
  const onContextMenu = vi.fn()
  const click = (el: Element, x: number, y: number) => {
    const e = createEvent.contextMenu(el, { clientX: x, clientY: y })
    fireEvent(el, e)
    return e.defaultPrevented
  }
  render(<Grid start={[at('a', 1, 2)]} defaultPage={1} />)
  expect(click(tile('a'), 90, 10)).toBe(false)
  give({ onContextMenu })
  expect(click(tile('a').firstChild as Element, 90, 10)).toBe(true)
  click(area(), 319, 159)
  click(area(), 900, -5) // its corner may stick out of the grid
  expect(onContextMenu.mock.calls).toEqual([
    [expect.objectContaining({ key: 'a' }), { x: 1, y: 0 }, { clientX: 90, clientY: 10 }],
    [null, { x: 3, y: 1 }, { clientX: 319, clientY: 159 }],
    [null, { x: 3, y: 0 }, { clientX: 900, clientY: -5 }],
  ])
})

describe('an item dragged in from outside', () => {
  const drag = (
    type: 'dragOver' | 'dragLeave' | 'drop',
    x: number,
    y: number,
    relatedTarget: Element | null = null,
  ) => {
    const e = createEvent[type](area())
    // happy-dom's drag events carry no place
    Object.defineProperties(e, {
      clientX: { value: x },
      clientY: { value: y },
      relatedTarget: { value: relatedTarget },
    })
    fireEvent(area(), e)
    return e.defaultPrevented
  }

  it('that the grid was told nothing of is not taken', () => {
    const onDropExternal = vi.fn()
    render(<Grid start={[at('a', 0, 0)]} onDropExternal={onDropExternal} />)
    expect([drag('dragOver', 200, 40), drag('drop', 200, 40), ghost()]).toEqual([false, false, undefined])
    expect(onDropExternal).not.toHaveBeenCalled()
  })

  it('has its ghost while it is over the grid or a tile of it, and lands under the cursor', () => {
    const onDropExternal = vi.fn()
    render(<Grid start={[at('a', 0, 0)]} pendingItem={{ w: 2, h: 1 }} onDropExternal={onDropExternal} guides={false} />)
    expect([drag('dragOver', 200, 40), ghost()]).toEqual([true, '2×1'])
    drag('dragLeave', 40, 40, tile('a'))
    expect(ghost()).toBe('2×1')
    drag('dragLeave', -5, 40, document.body)
    expect(ghost()).toBeUndefined()
    drag('dragOver', 210, 40)
    drag('dragOver', 212, 40)
    expect(drag('drop', 212, 120)).toBe(true)
    expect([onDropExternal.mock.calls, ghost()]).toEqual([[[2, 1]], undefined])
  })

  it('that is larger than the grid has no room', () => {
    const onDropExternal = vi.fn()
    render(<Grid start={[]} pendingItem={{ w: 5, h: 3 }} onDropExternal={onDropExternal} />)
    drag('dragOver', 200, 40)
    expect(ghost()).toBe('No room')
    drag('drop', 200, 40)
    expect(onDropExternal.mock.calls).toEqual([[0, 0]])
  })
})
