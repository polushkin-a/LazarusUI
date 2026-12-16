import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Animated } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useDragScroll } from './motion'

// The queue's wheel: a run of notches (a trackpad sends one every frame) scrolls every px it is given.

vi.mock('react-native-gesture-handler', () => {
  const chain: object = new Proxy({}, { get: (_, key) => (key === 'then' ? undefined : () => chain) })
  return { Gesture: { Pan: () => chain }, GestureDetector: ({ children }: { children: ReactNode }) => children }
})
afterEach(() => vi.restoreAllMocks())

describe('useDragScroll', () => {
  it('wheel notches arriving faster than the glide add up from where it is headed', () => {
    const aims: number[] = []
    // Each glide is still under way when the next notch comes (here they never move).
    vi.spyOn(Animated, 'timing').mockImplementation((_v, c) => {
      aims.push(c.toValue as number)
      return { start: () => {}, stop: () => {}, reset: () => {} }
    })
    const { result } = renderHook(() => useDragScroll(false, 500, 0))
    aims.length = 0
    for (let i = 0; i < 10; i++) act(() => result.current.wheel(1, 20))
    expect(aims.at(-1)).toBe(-200)
    for (let i = 0; i < 30; i++) act(() => result.current.wheel(1, 20))
    expect(aims.at(-1)).toBe(-500) // and no further than the end
  })
  it('less to scroll than where it is (a song gone, a bigger tile): back to the new end, not left past it', () => {
    const aims: number[] = []
    const off = { v: 0 }
    vi.spyOn(Animated, 'timing').mockImplementation((value, c) => {
      aims.push(c.toValue as number)
      return {
        start: (done?: (r: { finished: boolean }) => void) => {
          ;(value as Animated.Value).setValue(c.toValue as number) // lands at once
          off.v = c.toValue as number
          done?.({ finished: true })
        },
        stop: () => {},
        reset: () => {},
      }
    })
    const { result, rerender } = renderHook(({ max }) => useDragScroll(false, max, 0), { initialProps: { max: 500 } })
    act(() => result.current.wheel(1, 500)) // scrolled to the end
    expect(off.v).toBe(-500)
    rerender({ max: 120 })
    expect(off.v).toBe(-120)
    expect(result.current.fade.end).toBe(false)
    rerender({ max: 800 }) // more room: it stays where it is
    expect(off.v).toBe(-120)
  })
})
