// What scrolls and slides under a finger: a row of tabs too long for its place, and a drawer dragged out.
import { act, render, screen } from '@testing-library/react'
import { PanResponder, type PanResponderCallbacks, Text } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { layout } from '../../vite/layout'
import { Drawer } from './drawer'
import { ScrollableTabs } from './groups'
import { Segmented, Tabs } from './nav'

afterEach(() => void vi.restoreAllMocks())

const options = ['a', 'b', 'c', 'd', 'e'].map((value) => ({ value, label: value.toUpperCase() }))
type LayoutNode = Element & { __reactLayoutHandler?: (e: unknown) => void }

/** Lays the row out: five options of 100 px in a place of 250. */
function measure(option: 'tab' | 'radio') {
  const all = screen.getAllByRole(option)
  const strip = (all[0] as HTMLElement).closest('[role="tablist"], [role="radiogroup"]') as HTMLElement
  const scroller = [strip, ...strip.querySelectorAll('*')].find(
    (el) => 'scrollTo' in el && (el as LayoutNode).__reactLayoutHandler && el.contains(all[0] as Node),
  ) as HTMLElement
  const moved = vi.fn()
  scroller.scrollTo = (to?: unknown) => {
    const { x, left } = to as { x?: number; left?: number }
    moved(x ?? left)
  }
  layout(scroller, 250, 38)
  layout(scroller.firstElementChild as HTMLElement, 500, 38)
  all.forEach((el, i) => {
    let node: LayoutNode | null = el
    while (node && !node.__reactLayoutHandler) node = node.parentElement
    act(() => node?.__reactLayoutHandler?.({ nativeEvent: { layout: { x: i * 100, y: 0, width: 100, height: 38 } } }))
  })
  return moved
}

describe('a row of options too long for its place', () => {
  it.each([
    ['Tabs', Tabs, 'tab'],
    ['ScrollableTabs', ScrollableTabs, 'tab'],
    ['Segmented', Segmented, 'radio'],
  ] as const)('%s keeps the chosen one in sight', (_, Row, role) => {
    const { rerender } = render(<Row options={options} value="a" />)
    const moved = measure(role)
    expect(moved).not.toHaveBeenCalled()
    rerender(<Row options={options} value="b" />) // in sight already
    expect(moved).not.toHaveBeenCalled()
    rerender(<Row options={options} value="e" />)
    expect(moved.mock.calls).toEqual([[250]]) // its end at the end of the place
  })
})

describe('Drawer: dragged by its head', () => {
  const open = (side: 'end' | 'bottom', dismissible?: boolean) => {
    const make = vi.spyOn(PanResponder, 'create')
    const onClose = vi.fn()
    render(
      <Drawer open side={side} title="Filters" onClose={onClose} dismissible={dismissible}>
        <Text>Content</Text>
      </Drawer>,
    )
    layout(screen.getByRole('group', { name: 'Filters' }), 400, 400)
    const pan = make.mock.calls[0]?.[0] as Required<PanResponderCallbacks>
    const g = (dx: number, dy: number, v = 0) => ({ dx, dy, vx: v, vy: v }) as never
    const drop = (dx: number, dy: number, v?: number) =>
      act(() => {
        pan.onPanResponderMove({} as never, g(dx, dy, v))
        pan.onPanResponderRelease({} as never, g(dx, dy, v))
      })
    const starts = (dx: number, dy: number) => pan.onMoveShouldSetPanResponder({} as never, g(dx, dy))
    return { onClose, drop, starts }
  }

  it('towards its edge far enough, or with a flick, closes it', () => {
    const { onClose, drop } = open('end')
    drop(100, 0)
    expect(onClose).not.toHaveBeenCalled()
    drop(200, 0)
    expect(onClose).toHaveBeenCalledTimes(1)
    drop(20, 0, 0.8)
    expect(onClose).toHaveBeenCalledTimes(2)
  })

  it('takes only a finger that goes its way', () => {
    const { starts } = open('bottom')
    expect(starts(0, 10)).toBe(true)
    expect(starts(0, -10)).toBe(false)
    expect(starts(20, 10)).toBe(false)
  })

  it('without `dismissible` it can’t be dragged', () => {
    expect(open('end', false).starts(40, 0)).toBe(false)
  })
})
