// The insets of the VesselProvider: what opens at the edge of the screen keeps clear of them.
import { act, render, screen } from '@testing-library/react'
import type { ReactElement } from 'react'
import { Animated } from 'react-native'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { createToaster } from '@unspoken/vessel-ui-core'
import { layout } from '../../vite/layout'
import { Button } from '../controls/buttons'
import { Drawer } from '../controls/drawer'
import { Popover } from '../controls/popover'
import { Dialog } from '../controls/dialog'
import { ToastRegion } from '../controls/toastregion'
import { insetPadding } from './insets'
import { VesselProvider } from './VesselProvider'

const SAFE = { top: 59, right: 40, bottom: 34, left: 30 }
const app = (children: ReactElement, insets: Partial<typeof SAFE> | undefined = SAFE) => (
  <VesselProvider palette="palenight" scheme="dark" insets={insets}>
    {children}
  </VesselProvider>
)
const page = (width: number, height: number) => {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(width)
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(height)
  act(() => void window.dispatchEvent(new Event('resize')))
}
const padding = (el: HTMLElement) => {
  const s = getComputedStyle(el)
  return [s.paddingTop, s.paddingRight, s.paddingBottom, s.paddingLeft].map((v) => Number.parseFloat(v) || 0)
}
const at = (id: string) => screen.getByTestId(id)

beforeEach(() => {
  vi.useFakeTimers()
  page(400, 700)
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it.each([
  ['start', [59, 0, 34, 30], '390px'],
  ['end', [59, 40, 34, 0], '400px'],
  ['bottom', [0, 40, 34, 30], '400px'],
] as const)(
  'Drawer from the %s: its content clears the edges it touches, and keeps its width',
  (side, clear, width) => {
    render(app(<Drawer open side={side} onClose={() => {}} title="x" testID="d" />))
    expect(padding(at('d'))).toEqual(clear)
    expect(at('d').style.width).toBe(width)
  },
)

it('Drawer: a sheet stops under the notch; centred on a wide screen it clears only what reaches it', () => {
  const sheet = app(<Drawer open side="bottom" onClose={() => {}} title="x" testID="d" />)
  const { rerender } = render(sheet)
  // As high as its place, which starts below the notch.
  const top = () => [at('d').style.maxHeight, at('d').parentElement?.style.marginTop]
  expect(top()).toEqual(['100%', '67px']) // 59 + 8
  rerender(app(<Drawer open side="bottom" onClose={() => {}} title="x" testID="d" />, {}))
  expect(top()).toEqual(['100%', '48px'])
  page(664, 700) // 12 on either side
  rerender(sheet)
  expect(padding(at('d'))).toEqual([0, 28, 34, 18])
})

it('Drawer: starts wholly out of the window, the part under the notch too', () => {
  const at = (open: boolean) => app(<Drawer open={open} side="start" onClose={() => {}} title="x" testID="d" />)
  vi.spyOn(Animated, 'spring').mockReturnValue({
    start: () => {},
    stop: () => {},
  } as unknown as Animated.CompositeAnimation)
  const { rerender } = render(at(false))
  rerender(at(true))
  const out = Number(/translateX\((-?\d+)px\)/.exec(screen.getByTestId('d').style.transform)?.[1])
  expect(-out).toBeGreaterThanOrEqual(Number.parseFloat(screen.getByTestId('d').style.width))
})

it('insetPadding leaves out the sides with nothing to clear, so that a `padding` of the caller counts there', () => {
  expect(insetPadding({ top: 20, bottom: 0, left: 0, right: -5 })).toEqual({ paddingTop: 20 })
  expect(insetPadding({ left: 3 })).toEqual({ paddingLeft: 3 })
})

it('ToastRegion: `inset` counts from the safe area', () => {
  const toaster = createToaster()
  render(
    app(
      <>
        <ToastRegion toaster={toaster} testID="low" inset={10} />
        <ToastRegion toaster={toaster} testID="high" placement="top" inset={10} />
      </>,
    ),
  )
  const edges = ({ style: s }: HTMLElement) => [s.top, s.right, s.bottom, s.left]
  expect(edges(at('low'))).toEqual(['', '50px', '44px', '40px'])
  expect(edges(at('high'))).toEqual(['69px', '50px', '', '40px'])
})

it('Dialog: its margin to the edges is at least the safe area; an inline one has none to clear', () => {
  render(
    app(
      <>
        <Dialog open title="x" testID="d" />
        <Dialog open inline title="x" testID="inline" />
      </>,
    ),
  )
  expect(padding(at('d').parentElement as HTMLElement)).toEqual([59, 40, 34, 30])
  expect(padding(at('inline').parentElement as HTMLElement)).toEqual([24, 24, 24, 24])
})

it('Popover: opens inside the safe area, and turns over at its bottom', () => {
  const open = (x: number, y: number) => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(x, y, 80, 40))
    const { unmount } = render(
      app(
        <Popover defaultOpen testID="p" trigger={<Button>Open</Button>}>
          Text
        </Popover>,
      ),
    )
    act(() => vi.advanceTimersByTime(50))
    const card = at('p').parentElement as HTMLElement
    layout(card, 200, 100)
    const spot = [card.style.left, card.style.top]
    unmount()
    return spot
  }
  expect(open(0, 100)).toEqual(['38px', '146px']) // 30 + 8 from the left
  expect(open(320, 100)).toEqual(['152px', '146px']) // 400 - 40 - 8 - 200
  expect(open(100, 530)).toEqual(['100px', '424px']) // 100 more would end under 700 - 34 - 8
})

it('a VesselProvider without insets, a theme for one part of the app, leaves those above in force', () => {
  render(
    app(
      <VesselProvider palette="palenight" scheme="light">
        <Drawer open onClose={() => {}} title="x" testID="d" />
      </VesselProvider>,
    ),
  )
  expect(padding(at('d'))[0]).toBe(59)
})
