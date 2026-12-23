// How the controls move. A test runner's Animated jumps to the end, so the springs are caught here: what went where.
import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react'
import { getTheme } from '@vessel-ui/core'
import { AccessibilityInfo, Animated } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { Button, IconButton } from './buttons'
import { Squish } from './base'
import { Switch } from './fields'
import { ConnectedGroup } from './groups'
import { SPRING, useReducedMotion } from './motion'

const t = getTheme('palenight', 'dark')
/** Every spring asked for since the last look, as [stiffness, from, to]; none of them runs. */
let asked: [number | undefined, number, number][] = []
const took = () => asked.splice(0)
const catchSprings = () =>
  vi.spyOn(Animated, 'spring').mockImplementation((v, c) => {
    const from = (v as unknown as { __getValue(): number }).__getValue()
    asked.push([c.stiffness as number, from, c.toValue as number])
    return { start: () => {}, stop: () => {}, reset: () => {} } as unknown as Animated.CompositeAnimation
  })
const hold = (el: Element) => {
  fireEvent.mouseDown(el, { button: 0 })
  act(() => void vi.advanceTimersByTime(200))
}
beforeEach(() => {
  asked = []
  vi.useFakeTimers()
})
afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.useRealTimers()
})

it('the springs are the canon ones: damping ratio .6 for shapes, .8 for sheets and drawers', () => {
  const ratio = (s: { stiffness: number; damping: number }) => s.damping / (2 * Math.sqrt(s.stiffness))
  expect(Object.values(SPRING).map((s) => Math.round(ratio(s) * 100) / 100)).toEqual([0.6, 0.8, 0.8])
})

describe('shapes spring instead of jumping', () => {
  it("a held button's corners tighten with its scale, and come back", () => {
    catchSprings()
    render(<Button t={t}>Go</Button>)
    const b = screen.getByRole('button')
    expect(took()).toEqual([])
    hold(b)
    expect(took()).toEqual([
      [800, 1, 0.94],
      [800, 24, 14],
    ])
    expect(getComputedStyle(b).borderRadius).toBe('24px')
    act(() => void fireEvent.mouseUp(b, { button: 0 }))
    expect(took().map(([, , to]) => to)).toEqual([1, 24])
  })

  it('a corner on its way to 0 never goes below it, though the spring does', () => {
    const at = (r: number) => <Squish style={() => ({ borderRadius: r })}>x</Squish>
    const spring = vi.spyOn(Animated, 'spring').mockImplementation(
      (v) =>
        ({
          start: () => (v as Animated.Value).setValue(-2),
          stop: () => {},
          reset: () => {},
        }) as unknown as Animated.CompositeAnimation,
    )
    const { rerender } = render(at(20))
    rerender(at(0))
    expect(spring).toHaveBeenCalledTimes(1)
    expect(getComputedStyle(screen.getByRole('button')).borderRadius).toBe('0px')
  })

  it('an icon button turns from a circle into a rounded square when it is selected', () => {
    catchSprings()
    const { rerender } = render(<IconButton t={t} icon="add" title="A" />)
    rerender(<IconButton t={t} icon="add" title="A" selected />)
    expect(took()).toEqual([[800, 24, 16]])
  })

  it('in a connected group the chosen member grows and rounds, the last one shrinks back', () => {
    catchSprings()
    const options = ['a', 'b', 'c'].map((value) => ({ value, label: value }))
    const at = (value: string) => <ConnectedGroup t={t} options={options} value={value} onChange={() => {}} />
    const { rerender } = render(at('a'))
    rerender(at('b'))
    const all = took()
    expect(all.filter(([k]) => k === 380)).toEqual([
      [380, 1.45, 1],
      [380, 1, 1.45],
    ])
    // a's two inner corners tighten, b's four round; c keeps its shape
    expect(all.filter(([k]) => k === 800).map(([, from, to]) => `${from}→${to}`)).toEqual([
      '26→8',
      '26→8',
      '8→26',
      '8→26',
      '8→26',
      '8→26',
    ])
  })

  it('a switch knob swells under a press and slides on the same spring', () => {
    catchSprings()
    const { rerender } = render(<Switch t={t} active={false} onValueChange={() => {}} />)
    hold(screen.getByRole('switch'))
    expect(took()).toEqual([
      [800, 16, 24],
      [800, 6, 2],
    ])
    rerender(<Switch t={t} active onValueChange={() => {}} />)
    expect(took().map(([, , to]) => to)).toEqual([28, 20])
  })
})

describe('with reduced motion', () => {
  it('a shape is at once where it was going, and nothing springs', async () => {
    vi.useRealTimers()
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    catchSprings()
    const { result } = renderHook(() => useReducedMotion())
    await waitFor(() => expect(result.current).toBe(true))
    const { rerender } = render(<IconButton t={t} icon="add" title="A" />)
    rerender(<IconButton t={t} icon="add" title="A" selected />)
    expect(took()).toEqual([])
    expect(getComputedStyle(screen.getByRole('button')).borderRadius).toBe('16px')
  })

  it('all controls share one listener, dropped with the last of them; a failed ask means motion', async () => {
    vi.useRealTimers()
    const remove = vi.fn()
    let tell = (_: boolean) => {}
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockRejectedValue(new Error('no'))
    const add = vi.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_: string, f: typeof tell) => {
      tell = f
      return { remove }
    }) as never)
    const a = renderHook(() => useReducedMotion())
    const b = renderHook(() => useReducedMotion())
    await act(async () => {})
    expect([add.mock.calls.length, a.result.current]).toEqual([1, false])
    act(() => tell(true))
    act(() => tell(true))
    expect([a.result.current, b.result.current]).toEqual([true, true])
    a.unmount()
    expect(remove).not.toHaveBeenCalled()
    b.unmount()
    expect(remove).toHaveBeenCalledTimes(1)
  })
})
