// What a finger on a tile does, played through the handlers useTileGestures gives gesture-handler.
import { act, renderHook } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { type TileGesturesConfig, useTileGestures } from './useTileGestures'

vi.mock('react-native-reanimated', async () => {
  const { useRef } = await import('react')
  return {
    useSharedValue: <V,>(init: V) => useRef({ value: init }).current,
    withTiming: <V,>(to: V) => to,
    withSpring: <V,>(to: V) => to,
    runOnJS: <F,>(f: F) => f,
  }
})
// Every gesture made: its kind, its handlers, and what it was told (`enabled(false)` …).
type Made = { kind: string; on: Record<string, (e?: unknown, ok?: boolean) => void>; told: Record<string, unknown> }
const made: Made[] = []
vi.mock('react-native-gesture-handler', () => {
  const make = (kind: string) => {
    const g: Made = { kind, on: {}, told: {} }
    made.push(g)
    const chain: unknown = new Proxy(
      {},
      {
        get: (_, key: string) => (v: unknown) => {
          if (typeof v === 'function') g.on[key] = v as () => void
          else g.told[key] = v
          return chain
        },
      },
    )
    return chain
  }
  return { Gesture: new Proxy({}, { get: (_, kind: string) => () => make(kind) }) }
})

const setup = (config: Partial<TileGesturesConfig> = {}) => {
  const calls = {
    onSelect: vi.fn(),
    onActivate: vi.fn(),
    onFeedback: vi.fn(),
    onEdge: vi.fn(),
    setDragging: vi.fn(),
    commitMove: vi.fn(),
  }
  const { result, unmount, rerender } = renderHook(
    (next: Partial<TileGesturesConfig>) =>
      useTileGestures({
        box: { left: 80, top: 160, width: 74, height: 74 },
        landscape: false,
        screenW: 400,
        screenH: 800,
        editing: false,
        step: 80,
        ...calls,
        ...config,
        ...next,
      }),
    { initialProps: {} },
  )
  const of = (kind: string, n = 0) => made.filter((g) => g.kind === kind)[n] as Made
  return { calls, of, state: result, unmount, rerender }
}
beforeEach(() => void (made.length = 0))

describe('a tile in view mode', () => {
  it('a tap fires it, with the pressed look while the finger is down', () => {
    const { calls, of, state } = setup()
    const tap = of('Tap')
    act(() => tap.on.onBegin?.())
    expect(state.current.tapScale.value).toBe(0.95)
    act(() => {
      tap.on.onEnd?.()
      tap.on.onFinalize?.()
    })
    expect(state.current.tapScale.value).toBe(1)
    expect(calls.onActivate.mock.calls).toEqual([[false]])
    expect(calls.onFeedback).toHaveBeenCalledWith('tap')
    expect(calls.onSelect).not.toHaveBeenCalled()
  })

  it('a long press is its hold', () => {
    const { calls, of } = setup()
    act(() => of('LongPress').on.onStart?.())
    expect(calls.onActivate.mock.calls).toEqual([[true]])
    expect(calls.onFeedback).toHaveBeenCalledWith('hold')
  })

  it('a second tap counts only on a tile that has a double', () => {
    expect(setup().of('Tap', 1).told.enabled).toBe(false)
    made.length = 0
    const onDouble = vi.fn()
    const { of, calls } = setup({ onDouble })
    expect(of('Tap', 1).told).toMatchObject({ enabled: true, numberOfTaps: 2 })
    act(() => of('Tap', 1).on.onEnd?.())
    expect(onDouble).toHaveBeenCalledOnce()
    expect(calls.onActivate).not.toHaveBeenCalled()
  })

  it('a held key is down once and up once, also when the finger slides off', () => {
    const onPressHold = vi.fn()
    const { of, state } = setup({ onPressHold })
    const press = of('LongPress', 1)
    act(() => press.on.onFinalize?.()) // a touch that never became a press
    expect(onPressHold).not.toHaveBeenCalled()
    act(() => press.on.onStart?.())
    expect(state.current.tapScale.value).toBe(0.95)
    act(() => {
      press.on.onFinalize?.()
      press.on.onFinalize?.()
    })
    expect(onPressHold.mock.calls).toEqual([[true], [false]])
  })

  it('a key held as edit mode starts goes up: the gesture that would say so is gone', () => {
    const onPressHold = vi.fn()
    const { of, state, rerender } = setup({ onPressHold })
    act(() => of('LongPress', 1).on.onStart?.())
    rerender({ onActivate: vi.fn() }) // a new callback is no reason to let go
    expect(onPressHold.mock.calls).toEqual([[true]])
    rerender({ editing: true })
    expect(onPressHold.mock.calls).toEqual([[true], [false]])
    expect([state.current.tapScale.value, state.current.tapOpacity.value]).toEqual([1, 0])
  })

  it('can’t be dragged; one that does nothing can’t be pressed', () => {
    const { of } = setup({ onActivate: undefined })
    expect(of('Pan').told.enabled).toBe(false)
    expect(of('Tap').told.enabled).toBe(false)
    expect(of('LongPress').told.enabled).toBe(false)
  })
})

describe('a tile in edit mode', () => {
  it('a tap selects it, and a locked one too, which can’t be lifted', () => {
    const { calls, of } = setup({ editing: true, locked: true })
    act(() => of('Tap').on.onEnd?.())
    expect(calls.onSelect).toHaveBeenCalledOnce()
    expect(calls.onActivate).not.toHaveBeenCalled()
    expect(of('Pan').told.enabled).toBe(false)
  })

  it.each([
    ['edit mode ends', { editing: false }],
    ['it is locked', { locked: true }],
  ])('a key in the hand as %s is put down, once', (_, next) => {
    const { calls, of, state, rerender } = setup({ editing: true, onPressHold: vi.fn() })
    act(() => of('Pan').on.onStart?.())
    expect(calls.setDragging.mock.calls).toEqual([[true]])
    rerender(next)
    expect(calls.setDragging.mock.calls).toEqual([[true], [false]])
    expect(calls.onEdge).toHaveBeenLastCalledWith(0)
    expect(state.current.dragSV.value).toBe(0)
  })

  it('is dragged from where it is when it is lifted, not from where the finger landed on it', () => {
    const { calls, of, rerender } = setup({ editing: true })
    const { on } = of('Pan')
    act(() => on.onBegin?.())
    rerender({ box: { left: 240, top: 0, width: 74, height: 74 } }) // live data moves it before the hold is over
    act(() => {
      on.onStart?.()
      on.onUpdate?.({ translationX: 3, translationY: 2, absoluteX: 200, absoluteY: 400 })
      on.onEnd?.({}, true)
    })
    expect(calls.commitMove.mock.calls).toEqual([[243, 2]])
  })

  /** Which way the page would flip with the finger at each of these places. */
  const edges = (config: Partial<TileGesturesConfig>, places: { x?: number; y?: number }[]) => {
    made.length = 0
    const { calls, of } = setup({ editing: true, ...config })
    const { on } = of('Pan')
    act(() => {
      on.onBegin?.()
      on.onStart?.()
      for (const { x = 200, y = 400 } of places)
        on.onUpdate?.({ translationX: 0, translationY: 0, absoluteX: x, absoluteY: y })
    })
    return calls.onEdge.mock.calls.flat()
  }

  it('a grid as wide as the screen flips its page near the screen’s sides', () => {
    expect(edges({}, [{ x: 40 }, { x: 30 }, { x: 200 }, { x: 370 }])).toEqual([-1, 0, 1])
  })

  it('a grid in a pane flips at its own sides', () => {
    const bounds = { value: { left: 100, top: 150, right: 300, bottom: 500 } } as TileGesturesConfig['bounds']
    expect(edges({ bounds }, [{ x: 110 }, { x: 95 }, { x: 200 }, { x: 305 }])).toEqual([-1, 0, 1])
    // Turned, its pages go up and down.
    expect(edges({ bounds, landscape: true }, [{ y: 160 }, { y: 140 }, { y: 300 }, { y: 510 }])).toEqual([-1, 0, 1])
  })

  it('let go, it stops the page from flipping', () => {
    const { calls, of } = setup({ editing: true })
    act(() => {
      of('Pan').on.onStart?.()
      of('Pan').on.onFinalize?.()
    })
    expect(calls.setDragging.mock.calls).toEqual([[true], [false]])
    expect(calls.onEdge).toHaveBeenLastCalledWith(0)
  })
})

describe('a tile taken away under the finger', () => {
  it('lets go of a held key', () => {
    const onPressHold = vi.fn()
    const { of, unmount } = setup({ onPressHold })
    act(() => of('LongPress', 1).on.onStart?.())
    unmount()
    expect(onPressHold.mock.calls).toEqual([[true], [false]])
  })

  it('ends its drag, and the page stops flipping', () => {
    const { calls, of, unmount } = setup({ editing: true })
    act(() => of('Pan').on.onStart?.())
    unmount()
    expect(calls.setDragging.mock.calls).toEqual([[true], [false]])
    expect(calls.onEdge).toHaveBeenLastCalledWith(0)
    // one that nobody touched says nothing
    const idle = setup({ editing: true })
    idle.unmount()
    expect(idle.calls.setDragging).not.toHaveBeenCalled()
  })
})
