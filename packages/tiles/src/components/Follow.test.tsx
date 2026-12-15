import { act, render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { Animated, Text } from 'react-native'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Follow } from './Follow'

// The lyrics' column follows its current line; a finger takes it from wherever it is, even mid-glide.

afterEach(() => vi.restoreAllMocks())

type Pan = { translationY: number; velocityY: number }
const pan = vi.hoisted(() => ({}) as Record<string, (e: Pan, ok?: boolean) => void>)
vi.mock('react-native-gesture-handler', () => {
  const chain: object = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'then'
          ? undefined
          : (fn: unknown) => {
              if (typeof fn === 'function') pan[String(key)] = fn as (e: Pan, ok?: boolean) => void
              return chain
            },
    },
  )
  return { Gesture: { Pan: () => chain }, GestureDetector: ({ children }: { children: ReactNode }) => children }
})

type Laid = HTMLElement & { __reactLayoutHandler?: (e: object) => void }
const layout = (el: Element, y: number, height = 40) =>
  act(() => (el as Laid).__reactLayoutHandler?.({ nativeEvent: { layout: { x: 0, y, width: 200, height } } }))

function setup() {
  const lines = [0, 1, 2, 3, 4, 5].map((i) => <Text key={i}>line {i}</Text>)
  const el = (i: number) => (
    <Follow follow={{ i, anchor: 0.4, key: 'song', pad: 0 }} height={100} style={{}}>
      {lines}
    </Follow>
  )
  const r = render(el(0))
  const col = (r.container.firstChild as HTMLElement).firstChild as HTMLElement
  layout(col, 0, 240)
  const rows = [...col.children]
  for (const [i, row] of rows.entries()) layout(row, i * 40)
  const y = () => Number(/translateY\((-?[\d.]+)px\)/.exec(col.style.transform)?.[1] ?? 0)
  return { r, y, to: (i: number) => r.rerender(el(i)) }
}

describe('Follow', () => {
  it('taken mid-glide, the column waits for a native value to say where it is before following the finger', () => {
    let answer: ((v: number) => void) | undefined
    const { y, to } = setup()
    vi.spyOn(Animated.Value.prototype, 'stopAnimation').mockImplementation((cb) => {
      answer = cb ?? undefined
    })
    // The next line glides in (here it never ends).
    vi.spyOn(Animated, 'timing').mockReturnValue({ start: () => {}, stop: () => {}, reset: () => {} })
    const before = y()
    act(() => to(4))
    act(() => {
      pan.onStart?.({ translationY: 0, velocityY: 0 })
      pan.onUpdate?.({ translationY: 10, velocityY: 0 })
    })
    expect(y()).toBe(before) // held where it was, not drawn from the glide's end
    act(() => answer?.(-50))
    act(() => pan.onUpdate?.({ translationY: 12, velocityY: 0 }))
    expect(y()).toBe(-38)
  })

  it("taken at rest, a native value's late answer (from before the first moves) doesn't undo them", () => {
    let answer: ((v: number) => void) | undefined
    const { y } = setup()
    vi.spyOn(Animated.Value.prototype, 'stopAnimation').mockImplementation((cb) => {
      answer = cb ?? undefined
    })
    const rest = y()
    act(() => {
      pan.onStart?.({ translationY: 0, velocityY: 0 })
      pan.onUpdate?.({ translationY: -30, velocityY: 0 })
    })
    act(() => answer?.(rest)) // read before the move above reached the value
    act(() => pan.onUpdate?.({ translationY: -40, velocityY: 0 }))
    expect(y()).toBe(rest - 40)
  })
})
