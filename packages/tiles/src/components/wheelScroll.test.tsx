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
})
