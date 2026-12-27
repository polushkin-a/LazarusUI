import { act, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { AccessibilityInfo, I18nManager, Text } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import { type CollisionRules, EDGE_DWELL_MS, gapFor, getTheme, LABELS, type LabelsOf } from '@vessel-ui/core'
import { EdgeCue } from './EdgeCue'
import { GridView } from './GridView'
import { DraggableTile } from './DraggableTile'
import { Wiggle } from './editMode'
import type { GridItem } from './types'
import { usePager } from './usePager'
import { useTileGestures } from './useTileGestures'

// Reanimated's own mock (no Babel plugin here), with shared values that last across renders, as on a device, and
// timings that land at once without their end callbacks (the edge cue would otherwise flip pages in a loop) —
// unless a test asks for the next `timing.finish` of them to finish.
const timing = vi.hoisted(() => ({ finish: 0, last: [] as unknown[], at: null as number | null }))
vi.mock('react-native-reanimated', async () => {
  const { useRef } = await import('react')
  // @ts-expect-error reanimated ships its mock without types
  const ns = (await import('react-native-reanimated/lib/module/mock.js')) as { default?: Record<string, unknown> }
  const m = (ns.default ?? ns) as Record<string, unknown>
  return {
    ...m,
    default: m.default ?? m,
    useSharedValue: <V,>(init: V) => {
      const r = useRef<{ value: V } | null>(null)
      if (!r.current) r.current = { value: init }
      return r.current
    },
    withTiming: <V,>(to: V, cfg?: unknown, done?: (finished: boolean) => void) => {
      timing.last.push(cfg)
      if (timing.finish > 0 && done) {
        timing.finish--
        done(true)
      }
      // `at`: how far the next one has got when it is looked at
      const now = timing.at ?? to
      timing.at = null
      return now
    },
    runOnJS: <F,>(f: F) => f,
  }
})
// A gesture builder that keeps its handlers, so a test can play a swipe through them.
type Handlers = Record<string, (e?: unknown, success?: boolean) => void>
const built: { kind: string; h: Handlers; enabled?: unknown }[] = []
vi.mock('react-native-gesture-handler', async () => {
  const { createElement } = await import('react')
  const { View } = await import('react-native')
  const make = (kind: string) => {
    const g: (typeof built)[number] = { kind, h: {} }
    built.push(g)
    const b: Record<string, unknown> = new Proxy(
      {},
      {
        get: (_, key: string) =>
          key === 'then'
            ? undefined
            : key === '__h'
              ? g.h
              : (fn: unknown) => {
                  if (typeof fn === 'function' && key.startsWith('on')) g.h[key] = fn as (e?: unknown) => void
                  if (key === 'enabled') g.enabled = fn
                  return b
                },
      },
    )
    return b
  }
  return {
    Gesture: new Proxy({}, { get: (_, kind: string) => () => make(kind) }),
    GestureDetector: ({ children }: { children: unknown }) => children,
    GestureHandlerRootView: (p: object) => createElement(View, p),
  }
})

const t = getTheme('palenight', 'dark')
const items: GridItem[] = [
  { key: 'a', x: 0, y: 0, w: 2, h: 1 },
  { key: 'b', x: 2, y: 0, w: 1, h: 1 },
  { key: 'c', x: 0, y: 4, w: 1, h: 1 },
  { key: 'd', x: 0, y: 8, w: 1, h: 1 },
]
const pan = () => [...built].reverse().find((g) => g.kind === 'Pan' && g.h.onEnd) as { h: Handlers }

describe('usePager', () => {
  it('pages by rows: the page’s tiles, its neighbours, goToPage clamps to one blank page past the last', () => {
    const r = renderHook(() => usePager({ items, rows: 4, landscape: false, editing: false, stride: 400 }))
    expect(r.result.current.totalPages).toBe(3)
    expect(r.result.current.pageItems.map((i) => i.key)).toEqual(['a', 'b'])
    expect(r.result.current.sidePages.map((s) => s.page)).toEqual([1])
    act(() => r.result.current.goToPage(2))
    expect(r.result.current.pageBase).toBe(8)
    act(() => r.result.current.goToPage(9))
    expect(r.result.current.page).toBe(3)
    expect(r.result.current.totalPages).toBe(4)
    expect(r.result.current.pageItems).toEqual([])
    act(() => r.result.current.goToPage(9)) // no second blank page
    expect(r.result.current.page).toBe(3)
    act(() => r.result.current.goToPage(-3))
    expect(r.result.current.page).toBe(0)
  })

  it('a page left without tiles — the last ones moved off it — steps back to the last page that has some', () => {
    const r = renderHook(
      (p: { items: GridItem[] }) =>
        usePager({ items: p.items, rows: 4, landscape: false, editing: false, stride: 400 }),
      { initialProps: { items } },
    )
    act(() => r.result.current.goToPage(2))
    expect(r.result.current.page).toBe(2)
    r.rerender({ items: items.filter((i) => i.key !== 'd') })
    expect(r.result.current.page).toBe(1)
    expect(r.result.current.totalPages).toBe(2)
  })

  it('a tile let go on a fresh page keeps that page while its commit is on its way', () => {
    const r = renderHook(
      (p: { items: GridItem[] }) => usePager({ items: p.items, rows: 4, landscape: false, editing: true, stride: 400 }),
      { initialProps: { items } },
    )
    act(() => r.result.current.goToPage(2))
    act(() => r.result.current.setDraggingKey('a'))
    timing.finish = 2 // the fill, then the arrow's pulse
    act(() => r.result.current.onEdge(1)) // held at the edge until the cue fills: flips onto the fresh page 3
    expect(r.result.current.page).toBe(3)
    act(() => r.result.current.setDraggingKey(null)) // let go; the host hasn't answered yet
    expect(r.result.current.page).toBe(3)
    r.rerender({ items: items.map((i) => ({ ...i })) }) // a live-data tick: new objects, the same places
    expect(r.result.current.page).toBe(3)
    r.rerender({ items: items.map((i) => (i.key === 'a' ? { ...i, y: 12 } : i)) }) // the commit lands there
    expect(r.result.current.page).toBe(3)
  })

  it('a swipe past 30 % of the stride or a flick turns the page; a short slow one settles back', () => {
    const r = renderHook(() => usePager({ items, rows: 4, landscape: false, editing: false, stride: 400 }))
    const end = (translationX: number, velocityX = 0, success = true) =>
      act(() => {
        const g = pan()
        g.h.onStart?.()
        g.h.onUpdate?.({ translationX, translationY: 0 })
        g.h.onEnd?.({ translationX, translationY: 0, velocityX, velocityY: 0 }, success)
      })
    end(-200, -900, false) // the system took the touch away: back where it was
    expect(r.result.current.page).toBe(0)
    end(-200)
    expect(r.result.current.page).toBe(1)
    end(-20, -900)
    expect(r.result.current.page).toBe(2)
    end(-50)
    expect(r.result.current.page).toBe(2)
    end(300)
    expect(r.result.current.page).toBe(1)
    // rubber band past the first page
    act(() => r.result.current.goToPage(0))
    end(100)
    expect(r.result.current.page).toBe(0)
  })

  it('a swipe that catches the strip mid-glide leaves page and strip in one place', () => {
    const r = renderHook(() => usePager({ items, rows: 4, landscape: false, editing: false, stride: 400 }))
    const strip = () => {
      r.rerender()
      const { transform } = r.result.current.stripStyle as unknown as { transform: [{ translateX: number }] }
      return transform[0].translateX + 0 // no −0
    }
    const swipe = (translationX: number) =>
      act(() => {
        const g = pan()
        g.h.onStart?.()
        g.h.onEnd?.({ translationX, translationY: 0, velocityX: 0, velocityY: 0 }, true)
      })
    const caught = () => {
      timing.at = -10 // on its way from page 0 to page 1
      act(() => r.result.current.goToPage(1))
      expect(strip()).toBe(-10)
    }
    caught()
    swipe(0) // let go right there: back to page 0
    expect([r.result.current.page, strip()]).toEqual([0, 0])
    caught()
    swipe(-200) // on to page 1, which is shown already
    expect([r.result.current.page, strip()]).toEqual([1, -400])
    act(() => r.result.current.goToPage(2)) // and the next change glides as ever
    expect(strip()).toBe(-800)
  })

  it.each([0, 160, 640])('a strip that is measured anew (%i) under the finger stays on its page', (stride) => {
    const five = [0, 4, 8, 12, 16].map((y) => ({ key: `${y}`, x: 0, y, w: 1, h: 1 }))
    const r = renderHook((p) => usePager({ items: five, rows: 4, landscape: false, editing: false, ...p }), {
      initialProps: { stride: 400 },
    })
    act(() => r.result.current.goToPage(2))
    act(() => {
      pan().h.onStart?.()
      pan().h.onUpdate?.({ translationX: -20, translationY: 0 })
    })
    r.rerender({ stride })
    act(() => {
      if (stride) pan().h.onUpdate?.({ translationX: -30, translationY: 0 })
      // with no width the swipe is off, which ends it
      pan().h.onEnd?.({ translationX: -30, translationY: 0, velocityX: 0, velocityY: 0 }, stride > 0)
    })
    r.rerender({ stride })
    const { transform } = r.result.current.stripStyle as unknown as { transform: [{ translateX: number }] }
    expect([r.result.current.page, transform[0].translateX + 0]).toEqual([2, -2 * stride + 0])
  })

  it('a grid that has not been measured yet takes no swipe', () => {
    const at = (stride: number) => {
      renderHook(() => usePager({ items, rows: 4, landscape: false, editing: false, stride }))
      return (pan() as (typeof built)[number]).enabled
    }
    expect([at(0), at(400)]).toEqual([false, true])
  })

  it('landscape pages along y; a drag held at an edge shows the cue; the dragged tile stays on the page', () => {
    const r = renderHook(() => usePager({ items, rows: 4, landscape: true, editing: true, stride: 800 }))
    act(() => {
      const g = pan()
      g.h.onStart?.()
      g.h.onUpdate?.({ translationX: 0, translationY: -900 })
      g.h.onEnd?.({ translationX: 0, translationY: -900, velocityX: 0, velocityY: 0 }, true)
    })
    expect(r.result.current.page).toBe(1)
    act(() => {
      const g = pan() // along the other way it turns nothing
      g.h.onStart?.()
      g.h.onEnd?.({ translationX: -900, translationY: 0, velocityX: -900, velocityY: 0 }, true)
    })
    expect(r.result.current.page).toBe(1)
    act(() => r.result.current.goToPage(0))
    act(() => r.result.current.setDraggingKey('c'))
    expect(r.result.current.pageItems.map((i) => i.key)).toContain('c')
    act(() => r.result.current.onEdge(1))
    expect(r.result.current.edgeSide).toBe(1)
    const cue = render(<EdgeCue t={t} pager={r.result.current} />)
    expect(cue.container.innerHTML).not.toBe('')
    cue.unmount()
    act(() => r.result.current.onEdge(0))
    expect(r.result.current.edgeSide).toBe(0)
    expect(render(<EdgeCue t={t} pager={r.result.current} />).container.innerHTML).toBe('')
  })
})

describe('GridView', () => {
  const Grid = (p: {
    editing: boolean
    busy?: boolean
    onRemove?: (k: string) => void
    onSelect?: () => void
    labels?: LabelsOf<'grid'>
    rules?: CollisionRules<GridItem>
    sizes?: [number, number][]
  }) => {
    const pager = usePager({ items, rows: 4, landscape: false, editing: p.editing, stride: 400 })
    return (
      <GridView
        t={t}
        items={items}
        pager={pager}
        cols={4}
        rows={4}
        cell={74}
        editing={p.editing}
        selectedKey={p.editing ? 'a' : null}
        onSelect={p.onSelect}
        allowedSizes={() =>
          p.sizes ?? [
            [1, 1],
            [2, 1],
          ]
        }
        onCommit={() => true}
        onRemove={p.onRemove}
        canRotate={(i) => i.key === 'a'}
        busy={p.busy ? { key: 'b', box: { x: 2, y: 0, w: 1, h: 1 } } : null}
        labels={p.labels}
        rules={p.rules}
        renderTile={(i, size) => <span>{`${i.key}:${size.width}x${size.height}`}</span>}
      />
    )
  }

  it('view mode: the page’s tiles at their cell sizes; the next page waits off screen', () => {
    render(<Grid editing={false} />)
    expect(screen.getByText(`a:${2 * 74 + gapFor(74)}x74`)).toBeTruthy()
    expect(screen.getByText('b:74x74')).toBeTruthy()
    expect(screen.getByText('c:74x74')).toBeTruthy()
  })

  it('edit mode: the chrome — remove, rotate, the size chip — and a busy tile parks with a spinner', () => {
    const onRemove = vi.fn()
    render(<Grid editing onRemove={onRemove} busy />)
    const remove = screen.getAllByRole('button', { name: 'Remove tile' })
    fireEvent.click(remove[0])
    expect(onRemove).toHaveBeenCalledWith('a')
    expect(screen.getByRole('button', { name: 'Rotate tile' })).toBeTruthy()
    expect(screen.queryByText('b:74x74')).toBeNull()
    expect(screen.getByRole('progressbar')).toBeTruthy()
  })

  it('a turn the collision rules refuse greys out the ↻ badge', () => {
    const turns: [number, number][] = [
      [2, 1],
      [1, 2],
    ]
    const { rerender } = render(<Grid editing rules={{}} sizes={turns} />)
    expect(screen.getByRole('button', { name: 'Rotate tile' }).getAttribute('aria-disabled')).not.toBe('true')
    rerender(<Grid editing rules={{ custom: [() => false] }} sizes={turns} />)
    expect(screen.getByRole('button', { name: 'Rotate tile' }).getAttribute('aria-disabled')).toBe('true')
  })

  it('edit mode: the chrome speaks the given language', () => {
    render(<Grid editing onRemove={() => {}} labels={{ remove: 'Убрать плитку', rotate: 'Повернуть плитку' }} />)
    expect(screen.getAllByRole('button', { name: 'Убрать плитку' }).length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: 'Повернуть плитку' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'Remove tile' })).toBeNull()
  })

  it("a drop that won't land shows the given “no room” on its ghost", () => {
    const tileProps = {
      p: { key: 'a', x: 0, y: 0, w: 1, h: 1 },
      t,
      step: 80,
      cols: 4,
      rows: 4,
      pageBase: 0,
      box: { left: 0, top: 0, width: 74, height: 74 },
      selected: false,
      allowed: [[1, 1]] as [number, number][],
      others: [],
      screenW: 400,
      screenH: 800,
      landscape: false,
      editing: true,
      index: 0,
      onSelect: () => {},
      onCommit: () => true,
      dropOk: false,
      onDrag: () => {},
      onEdge: () => {},
      renderContent: () => null,
      labels: LABELS.grid,
    }
    const { rerender } = render(<DraggableTile {...tileProps} />)
    expect(screen.getByText('No room')).toBeTruthy()
    rerender(<DraggableTile {...tileProps} labels={{ ...LABELS.grid, noRoom: 'Нет места' }} />)
    expect(screen.getByText('Нет места')).toBeTruthy()
    expect(screen.queryByText('No room')).toBeNull()
  })

  it('the edge cue fades away from the edge it stands at', () => {
    const line = (edgeSide: 1 | -1, landscape: boolean) => {
      const pager = { edgeSide, landscape, edgeFillStyle: {} } as unknown as Parameters<typeof EdgeCue>[0]['pager']
      const g = render(<EdgeCue t={t} pager={pager} />).container.querySelector('linearGradient') as Element
      return ['x1', 'y1', 'x2', 'y2'].map((k) => g.getAttribute(k)).join(' ')
    }
    expect([line(-1, false), line(1, false)]).toEqual(['0% 0% 100% 0%', '100% 0% 0% 0%'])
    expect([line(-1, true), line(1, true)]).toEqual(['0% 0% 0% 100%', '0% 100% 0% 0%'])
  })

  it('the edge cue glows in any colour a theme takes (rgb(), #rgb), fading to a clear version of it', () => {
    const pager = { edgeSide: 1, landscape: false, edgeFillStyle: {} } as unknown as Parameters<
      typeof EdgeCue
    >[0]['pager']
    const glow = (primary: string) =>
      [...render(<EdgeCue t={{ ...t, primary }} pager={pager} />).container.querySelectorAll('stop')].map((s) => [
        s.getAttribute('stop-color'),
        Number(s.getAttribute('stop-opacity')).toFixed(1),
      ])
    // a phone takes no opacity from the colour of a stop, so it stands apart from it
    expect(glow('rgb(120, 90, 255)')).toEqual([
      ['rgba(120, 90, 255, 1)', '0.5'],
      ['rgba(120, 90, 255, 1)', '0.0'],
    ])
    expect(glow('#abc')[1]).toEqual(['rgba(170, 187, 204, 1)', '0.0'])
  })
})

describe('a drag in the hands of useTileGestures', () => {
  const setup = () => {
    const calls = { commit: vi.fn(), hover: vi.fn(), settle: () => {} }
    const at = (top: number) => ({ left: 80, top, width: 74, height: 74 })
    const r = renderHook(
      (p: { top: number }) => {
        const g = useTileGestures({
          box: at(p.top),
          landscape: false,
          screenW: 400,
          screenH: 800,
          editing: true,
          onSelect: () => {},
          setDragging: () => {},
          onEdge: () => {},
          commitMove: calls.commit,
          step: 80,
          onHoverCell: calls.hover,
        })
        return g
      },
      { initialProps: { top: 160 } },
    )
    const h = pan().h
    const pos = () => [r.result.current.px.value, r.result.current.py.value]
    const lift = () =>
      act(() => {
        h.onBegin()
        h.onStart()
        h.onUpdate({ translationX: 100, translationY: 10, absoluteX: 200, absoluteY: 400 })
      })
    return { r, h, pos, lift, calls }
  }

  it('a page flip under a still finger leaves the tile in it, and reports the cell on the new page', () => {
    const { r, h, pos, lift, calls } = setup()
    lift()
    expect(pos()).toEqual([180, 170])
    calls.hover.mockClear()
    r.rerender({ top: 160 - 640 }) // the next page: the tile's own box is a page above
    expect(pos()).toEqual([180, 170])
    expect(calls.hover).toHaveBeenCalledWith(180, 170)
    act(() => {
      h.onEnd({}, true)
      h.onFinalize({}, true)
    })
    expect(calls.commit).toHaveBeenCalledWith(180, 170)
    r.rerender({ top: 0 }) // the commit lands: the tile follows the model again
    expect(pos()).toEqual([80, 0])
  })

  it('a drag the system cancels commits nothing', () => {
    const { h, lift, calls } = setup()
    lift()
    act(() => {
      h.onEnd({}, false)
      h.onFinalize({}, false)
    })
    expect(calls.commit).not.toHaveBeenCalled()
  })
})

describe('GridView gestures', () => {
  const Host = ({ onCommit, cell = 74 }: { onCommit?: (key: string, box: object) => void; cell?: number }) => {
    const pager = usePager({ items, rows: 4, landscape: false, editing: !!onCommit, stride: 400 })
    return (
      <GridView
        t={t}
        items={items}
        pager={pager}
        cols={4}
        rows={4}
        cell={cell}
        gap={cell === 74 ? 6 : 20}
        editing={!!onCommit}
        selectedKey="b"
        allowedSizes={() => [
          [1, 1],
          [2, 1],
        ]}
        onCommit={(k, b) => onCommit?.(k, b)}
        renderTile={(i, size) => <span>{`${i.key}:${size.width}`}</span>}
      />
    )
  }

  it('an edge pad resizes on release, and not when the system cancels the touch', () => {
    const onCommit = vi.fn()
    built.length = 0
    render(<Host onCommit={onCommit} />)
    // The pads are the pans that never use onEnd; `e` is the second of n, e, s, w.
    const drag = (success: boolean) =>
      act(() => {
        for (const g of built.filter((b) => b.kind === 'Pan' && !b.h.onEnd).slice(-4)) {
          g.h.onBegin({ absoluteX: 0, absoluteY: 0 })
          g.h.onUpdate({ absoluteX: 80, absoluteY: 0 })
          g.h.onFinalize({}, success)
        }
      })
    drag(false)
    expect(onCommit).not.toHaveBeenCalled()
    drag(true)
    expect(onCommit).toHaveBeenCalledWith('b', { x: 2, y: 0, w: 2, h: 1 })
  })

  it('a neighbour page moves with the strip when the grid turns (same tiles, another gap)', () => {
    const Turn = ({ landscape }: { landscape: boolean }) => {
      const pager = usePager({ items, rows: 4, landscape, editing: false, stride: 400 })
      return (
        <GridView
          t={t}
          items={items}
          pager={pager}
          cols={4}
          rows={4}
          cell={74}
          editing={false}
          allowedSizes={() => [[1, 1]]}
          onCommit={() => true}
          renderTile={(i) => <span>{i.key}</span>}
        />
      )
    }
    const { rerender } = render(<Turn landscape={false} />)
    const slot = () => screen.getByText('c').parentElement?.parentElement as HTMLElement
    expect(slot().style.left).toBe('400px')
    rerender(<Turn landscape />)
    expect(slot().style.top).toBe('400px')
  })
})

describe('reduced motion', () => {
  it('the edge dwell still takes its time: reanimated would end it at once and flip page after page', () => {
    const r = renderHook(() => usePager({ items, rows: 4, landscape: false, editing: true, stride: 400 }))
    timing.last.length = 0
    act(() => r.result.current.onEdge(1))
    expect(timing.last[0]).toMatchObject({ duration: EDGE_DWELL_MS, reduceMotion: 'never' })
  })

  it('tiles do not wiggle', async () => {
    const spy = vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { container } = render(
      <Wiggle index={1}>
        <span>x</span>
      </Wiggle>,
    )
    expect(container.innerHTML).toContain('rotate') // until the setting is known
    await waitFor(() => expect(container.innerHTML).not.toContain('rotate'))
    spy.mockRestore()
  })
})

describe('right to left', () => {
  it('the board stays as it is laid out, from the left; what is drawn in a tile reads the app’s way', () => {
    const i18n = I18nManager as { isRTL: boolean }
    i18n.isRTL = true
    try {
      const Board = () => {
        const pager = usePager({ items, rows: 4, landscape: false, editing: false, stride: 400 })
        return (
          <GridView
            t={t}
            items={items}
            pager={pager}
            cols={4}
            rows={4}
            cell={80}
            editing={false}
            allowedSizes={() => []}
            onCommit={() => {}}
            renderTile={(w) => <Text>{`tile ${w.key}`}</Text>}
          />
        )
      }
      const { container } = render(<Board />)
      const board = container.firstElementChild as HTMLElement
      expect(board.style.direction || getComputedStyle(board).direction).toBe('ltr')
      const inside = screen.getByText('tile a').parentElement as HTMLElement
      expect(getComputedStyle(inside).direction).toBe('rtl')
      const cue = render(<EdgeCue t={t} pager={{ edgeSide: -1, landscape: false } as never} />).container
      expect(getComputedStyle(cue.firstElementChild as Element).right).toBe('0px')
    } finally {
      i18n.isRTL = false
    }
  })
})

describe('a tile in hand while the app changes the layout', () => {
  const at = (key: string, x: number, y: number, more: object = {}): GridItem => ({ key, x, y, w: 1, h: 1, ...more })
  type Pager = ReturnType<typeof usePager>
  let pager: Pager
  const onCommit = vi.fn()
  /** The drag of the tile: the pager's swipe has no `onFinalize`. */
  const drag = () =>
    [...built].reverse().find((g) => g.kind === 'Pan' && g.h.onEnd && g.h.onFinalize) as { h: Handlers }
  const Host = ({
    list,
    sizes = [],
    editing = true,
    takes = true,
  }: {
    list: GridItem[]
    sizes?: [number, number][]
    editing?: boolean
    takes?: boolean
  }) => {
    pager = usePager({ items: list, rows: 4, landscape: false, editing, stride: 400 })
    return (
      <GridView
        t={t}
        items={list}
        pager={pager}
        cols={4}
        rows={4}
        cell={74}
        gap={6}
        editing={editing}
        selectedKey="b"
        allowedSizes={() => sizes}
        onCommit={(k, b) => {
          onCommit(k, b)
          return takes
        }}
        renderTile={(i) => <span>{i.key}</span>}
      />
    )
  }
  /** Lifts the only tile of the page and holds it at the right edge until the page turns. */
  const carry = () => {
    const h = drag().h
    act(() => {
      h.onBegin()
      h.onStart()
    })
    timing.finish = 2 // the fill, then the arrow's pulse
    act(() => pager.onEdge(1))
    return () => drag().h
  }

  /** The drag of the first tile made. */
  const h = () => built.find((g) => g.kind === 'Pan' && g.h.onEnd && g.h.onFinalize)?.h as Handlers
  const slot = (key: string) => {
    let el = screen.getByText(key) as HTMLElement
    while (!el.style.zIndex) el = el.parentElement as HTMLElement
    return el
  }

  it('live data under a tile in hand leaves the others where the drop would, and a drop’s own layout ends that', () => {
    const list = () => [at('a', 0, 0), at('b', 1, 0)]
    const moved = () => /translateX\((-?\d+)/.exec(slot('b').style.transform)?.[1]
    built.length = 0
    const { rerender } = render(<Host list={list()} />)
    act(() => {
      h().onBegin()
      h().onStart()
      h().onUpdate({ translationX: 80, translationY: 0, absoluteX: 200, absoluteY: 100 })
    })
    const same = list()
    rerender(<Host list={same} />)
    rerender(<Host list={same} />)
    expect(moved()).toBe('0') // a tick of data: b still makes room
    act(() => {
      h().onEnd({}, true)
      h().onFinalize({}, true)
    })
    expect(onCommit).toHaveBeenLastCalledWith('a', { x: 1, y: 0, w: 1, h: 1 })
    const done = [at('a', 1, 0), at('b', 2, 0)] // the app put it elsewhere than the preview
    rerender(<Host list={done} />)
    rerender(<Host list={done} />)
    expect(moved()).toBe('160')
  })

  it('a neighbour page is drawn anew when its tiles change, whatever their keys are', () => {
    const here = at('h', 0, 0)
    const { rerender } = render(<Host editing={false} list={[here, at('a', 0, 4), at('b', 1, 4)]} />)
    rerender(<Host editing={false} list={[here, at('a:0,4,1,1 b', 1, 4)]} />)
    expect([screen.queryByText('a'), screen.queryByText('a:0,4,1,1 b')]).toEqual([null, expect.anything()])
  })

  it('is over every other tile, and in a browser keeps the mouse that outruns it', () => {
    built.length = 0
    render(<Host list={[at('a', 0, 0), at('b', 1, 0)]} />)
    const tile = slot('a')
    const button = screen.getByText('a').closest('[tabindex]') as HTMLElement
    const take = vi.fn()
    button.setPointerCapture = take
    fireEvent.pointerDown(button, { pointerId: 7 })
    expect(take).not.toHaveBeenCalled() // a click is not a drag
    act(() => {
      h().onBegin()
      h().onStart()
    })
    expect(take.mock.calls).toEqual([[7]])
    expect(Number(tile.style.zIndex)).toBeGreaterThan(Number(slot('b').style.zIndex))
    act(() => h().onFinalize({}, false))
    expect(tile.style.zIndex).toBe('1')
    take.mockImplementation(() => {
      throw new Error('NotFoundError')
    })
    expect(() => act(() => h().onStart())).not.toThrow() // let go in the meantime
  })

  it('taken away under the finger, the last of its page: the grid steps back', () => {
    const list = [at('a', 0, 0), at('b', 0, 4)]
    const { rerender } = render(<Host list={list} />)
    act(() => pager.goToPage(1))
    act(() => pager.setDraggingKey('b'))
    rerender(<Host list={list.slice(0, 1)} />)
    expect(pager.page).toBe(0)
  })

  it.each([
    ['the system cancels the drag', false, true],
    ['the app refuses the drop', true, false],
  ])('carried to another page when %s: the page it is on is shown', (_, done, takes) => {
    render(<Host list={[at('b', 1, 0)]} takes={takes} />)
    const h = carry()
    expect(pager.page).toBe(1)
    act(() => {
      h().onEnd({}, done)
      h().onFinalize({}, done)
    })
    expect(pager.page).toBe(0)
  })

  it('…and a drop that is taken keeps the page it was carried to', () => {
    render(<Host list={[at('b', 1, 0)]} />)
    const h = carry()
    act(() => {
      h().onEnd({}, true)
      h().onFinalize({}, true)
    })
    expect(pager.page).toBe(1)
  })

  describe('by an edge pad', () => {
    const two: [number, number][] = [
      [1, 1],
      [2, 1],
    ]
    const pad = () => built.filter((b) => b.kind === 'Pan' && !b.h.onEnd).slice(-4)[1] as { h: Handlers }
    const pull = () =>
      act(() => {
        const { h } = pad()
        h.onBegin({ absoluteX: 0, absoluteY: 0 })
        h.onUpdate({ absoluteX: 80, absoluteY: 0 })
      })

    it('a size that is no longer allowed, or a neighbour that has come in the way, is not committed', () => {
      for (const next of [
        <Host key="h" list={[at('b', 1, 0)]} sizes={[[1, 1]]} />,
        <Host key="h" list={[at('b', 1, 0), at('c', 2, 0)]} sizes={two} />,
      ]) {
        onCommit.mockClear()
        const { rerender, unmount } = render(<Host key="h" list={[at('b', 1, 0)]} sizes={two} />)
        pull()
        rerender(next)
        act(() => pad().h.onFinalize({}, true))
        expect(onCommit).not.toHaveBeenCalled()
        unmount()
      }
    })

    it('a tile that is locked meanwhile keeps no ghost, and starts afresh when it is free again', () => {
      const free = <Host list={[at('b', 1, 0)]} sizes={two} />
      const { container, rerender } = render(free)
      const before = container.innerHTML
      pull()
      expect(container.innerHTML).not.toBe(before)
      rerender(<Host list={[at('b', 1, 0, { locked: true })]} sizes={two} />)
      rerender(free)
      expect(container.innerHTML).toBe(before)
    })
  })
})
