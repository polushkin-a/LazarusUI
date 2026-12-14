import { act, render } from '@testing-library/react'
import { type ReactNode, useState } from 'react'
import { flushSync } from 'react-dom'
import { View } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import { Pager } from './Pager'

// A paged strip always settles on a page when the finger lifts: the one the caller turns to, else the one it was on.

type Pan = { translationX: number; velocityX: number }
// The gesture stand-in keeps the pan's callbacks, so a test can swipe.
const pan = vi.hoisted(() => ({}) as Record<string, (e: Pan) => void>)
vi.mock('react-native-gesture-handler', () => {
  const chain: object = new Proxy(
    {},
    {
      get: (_, key) =>
        key === 'then'
          ? undefined
          : (fn: unknown) => {
              if (typeof fn === 'function') pan[String(key)] = fn as (e: Pan) => void
              return chain
            },
    },
  )
  return { Gesture: { Pan: () => chain }, GestureDetector: ({ children }: { children: ReactNode }) => children }
})

const W = 300
type Laid = HTMLElement & { __reactLayoutHandler?: (e: object) => void }

function setup(onTurn?: (p: number) => void, page = 0) {
  const kids = [0, 1, 2].map((i) => <View key={i} style={{ width: W }} />)
  const r = render(
    <Pager page={page} count={3} style={{}} onTurn={onTurn}>
      {kids}
    </Pager>,
  )
  const root = r.container.firstChild as Laid
  act(() => root.__reactLayoutHandler?.({ nativeEvent: { layout: { width: W, height: 100 } } }))
  const strip = root.firstChild as HTMLElement
  /** Where the strip sits, px (its translateX). */
  const x = () => Number(/translateX\((-?[\d.]+)px\)/.exec(strip.style.transform)?.[1] ?? 0)
  /** A swipe of `dx` px, released. */
  const swipe = (dx: number) =>
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: dx, velocityX: 0 })
      pan.onEnd?.({ translationX: dx, velocityX: 0 })
    })
  return { ...r, x, swipe }
}

describe('Pager', () => {
  it('without a listener, a 30 % swipe slides back: the page is the caller’s', async () => {
    const { x, swipe } = setup()
    expect(x()).toBe(0)
    swipe(-0.3 * W)
    await vi.waitFor(() => expect(x()).toBe(0))
  })

  it('a listener that does not turn the page gets the strip back on its page', async () => {
    const onTurn = vi.fn()
    const { x, swipe } = setup(onTurn)
    swipe(-0.4 * W)
    expect(onTurn).toHaveBeenCalledWith(1)
    await vi.waitFor(() => expect(x()).toBe(0))
  })

  it('a short swipe reports nothing and slides back', async () => {
    const onTurn = vi.fn()
    const { x, swipe } = setup(onTurn)
    swipe(-0.1 * W)
    expect(onTurn).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(x()).toBe(0))
  })

  it('with a listener that turns, the strip glides to the page that comes back', async () => {
    const onTurn = vi.fn()
    const { x, swipe, rerender } = setup(onTurn)
    swipe(-0.3 * W)
    expect(onTurn).toHaveBeenCalledWith(1)
    rerender(
      <Pager page={2} count={3} style={{}} onTurn={onTurn}>
        {[0, 1, 2].map((i) => (
          <View key={i} style={{ width: W }} />
        ))}
      </Pager>,
    )
    await vi.waitFor(() => expect(x()).toBe(-2 * W))
  })

  it('a caller that turns at once (flushSync) ends on its new page, not the old one', async () => {
    function Host() {
      const [page, setPage] = useState(0)
      return (
        <Pager page={page} count={3} style={{}} onTurn={(p) => flushSync(() => setPage(p))}>
          {[0, 1, 2].map((i) => (
            <View key={i} style={{ width: W }} />
          ))}
        </Pager>
      )
    }
    const r = render(<Host />)
    const root = r.container.firstChild as Laid
    act(() => root.__reactLayoutHandler?.({ nativeEvent: { layout: { width: W, height: 100 } } }))
    const strip = root.firstChild as HTMLElement
    const x = () => Number(/translateX\((-?[\d.]+)px\)/.exec(strip.style.transform)?.[1] ?? 0)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.3 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 })
    })
    await vi.waitFor(() => expect(x()).toBe(-W))
    await new Promise((ok) => setTimeout(ok, 400))
    expect(x()).toBe(-W)
  })
})
