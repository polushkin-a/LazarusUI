import { act, fireEvent, render } from '@testing-library/react'
import { type ReactNode, useState } from 'react'
import { flushSync } from 'react-dom'
import { Animated, View } from 'react-native'
import { describe, expect, it, vi } from 'vitest'
import { Pager } from './Pager'

// A paged strip always settles on a page when the finger lifts: the one the caller turns to, else the one it was on.

type Pan = { translationX: number; velocityX: number }
// The gesture stand-in keeps the pan's callbacks, so a test can swipe.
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
      pan.onEnd?.({ translationX: dx, velocityX: 0 }, true)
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
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 }, true)
    })
    await vi.waitFor(() => expect(x()).toBe(-W))
    await new Promise((ok) => setTimeout(ok, 400))
    expect(x()).toBe(-W)
  })

  it('a caller that turns a moment later (a slow or deferred update) never sees the strip bounce back first', async () => {
    let turnTo: (p: number) => void = () => {}
    function Host() {
      const [page, setPage] = useState(0)
      turnTo = setPage
      return (
        <Pager page={page} count={3} style={{}} onTurn={(p) => setTimeout(() => turnTo(p), 300)}>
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
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 }, true)
    })
    const seen = [x()]
    for (let i = 0; i < 50; i++) {
      await act(() => new Promise((ok) => setTimeout(ok, 16)))
      seen.push(x())
    }
    // Only ever towards the new page (allowing for rounding), and there in the end.
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThanOrEqual(seen[i - 1] + 0.5)
    expect(seen.at(-1)).toBe(-W)
  })

  it('a listener that does not turn never shows the page it did not choose', async () => {
    const { x, swipe } = setup(vi.fn())
    swipe(-0.4 * W)
    const seen = [x()]
    for (let i = 0; i < 70; i++) {
      await act(() => new Promise((ok) => setTimeout(ok, 16)))
      seen.push(x())
    }
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(-0.4 * W - 0.5)
    expect(seen.at(-1)).toBe(0)
  })

  it('a finger back on the strip before the caller answered keeps it where the finger holds it', async () => {
    const { x, swipe } = setup(vi.fn())
    swipe(-0.4 * W)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -10, velocityX: 0 })
    })
    const held = x()
    await act(() => new Promise((ok) => setTimeout(ok, 400)))
    expect(x()).toBe(held)
  })

  it('one that mounts on a later page is there at once, without sliding', () => {
    const timing = vi.spyOn(Animated, 'timing')
    const { x } = setup(vi.fn(), 2)
    expect(x()).toBe(-2 * W)
    expect(timing).not.toHaveBeenCalled()
    timing.mockRestore()
  })

  it('a tap while a reported turn is on its way leaves the strip for the turn to settle', async () => {
    let turnTo: (p: number) => void = () => {}
    function Host() {
      const [page, setPage] = useState(0)
      turnTo = setPage
      return (
        <Pager page={page} count={3} style={{}} onTurn={(p) => setTimeout(() => turnTo(p), 200)}>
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
      pan.onUpdate?.({ translationX: -0.4 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.4 * W, velocityX: 0 }, true)
    })
    const seen = [x()]
    for (let i = 0; i < 40; i++) {
      // A tap 48 ms in: the pan never activates and finalizes without success.
      if (i === 3) act(() => pan.onFinalize?.({ translationX: 0, velocityX: 0 }, false))
      await act(() => new Promise((ok) => setTimeout(ok, 16)))
      seen.push(x())
    }
    for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeLessThanOrEqual(seen[i - 1] + 0.5)
    expect(seen.at(-1)).toBe(-W)
  })

  /** A host whose page follows each reported turn `ms` later; it records the turns. */
  function slow(ms: number, page = 0, count = 3) {
    const turns: number[] = []
    let turnTo: (p: number) => void = () => {}
    function Host() {
      const [pg, setPg] = useState(page)
      turnTo = setPg
      return (
        <Pager
          page={pg}
          count={count}
          style={{}}
          onTurn={(p) => {
            turns.push(p)
            setTimeout(() => turnTo(p), ms)
          }}
        >
          {Array.from({ length: count }, (_, i) => (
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
    return { root, x, turns }
  }
  const pause = (ms: number) => act(() => new Promise((ok) => setTimeout(ok, ms)))

  it('a finger that takes the strip again before the turn arrives is not pulled, and its swipe counts from that turn', async () => {
    const { x, turns } = slow(300)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.4 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.4 * W, velocityX: 0 }, true)
    })
    await pause(50)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.25 * W, velocityX: 0 })
    })
    const held = x()
    await pause(400) // the caller's page 1 arrives meanwhile
    expect(x()).toBe(held)
    act(() => pan.onEnd?.({ translationX: -0.25 * W, velocityX: 0 }, true))
    await pause(600)
    expect(turns).toEqual([1, 2]) // two swipes, two pages, like two wheel notches
    expect(x()).toBe(-2 * W)
  })

  it('a swipe the long-press drag takes over turns nothing and slides back', async () => {
    const onTurn = vi.fn()
    const { x } = setup(onTurn)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.3 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 }, false)
    })
    expect(onTurn).not.toHaveBeenCalled()
    await vi.waitFor(() => expect(x()).toBe(0))
  })

  it('a strip resized while a turn is on its way settles at the new width', async () => {
    const onTurn = vi.fn()
    const kids = [0, 1, 2].map((i) => <View key={i} style={{ width: W }} />)
    const r = render(
      <Pager page={1} count={3} style={{}} onTurn={onTurn}>
        {kids}
      </Pager>,
    )
    const root = r.container.firstChild as Laid
    const lay = (width: number) =>
      act(() => root.__reactLayoutHandler?.({ nativeEvent: { layout: { width, height: 100 } } }))
    lay(W)
    const strip = root.firstChild as HTMLElement
    const x = () => Number(/translateX\((-?[\d.]+)px\)/.exec(strip.style.transform)?.[1] ?? 0)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.3 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 }, true)
    })
    expect(onTurn).toHaveBeenCalledWith(2)
    lay(2 * W)
    await pause(900)
    expect(x()).toBe(-2 * W)
  })

  it('wheel notches faster than the caller turns still step one page each', async () => {
    const { root, turns } = slow(450)
    fireEvent.wheel(root, { deltaY: 100 })
    await pause(400)
    fireEvent.wheel(root, { deltaY: 100 })
    expect(turns).toEqual([1, 2])
  })

  it('going back before the caller drew the page asked for is reported too, so it ends where the user went', async () => {
    const { root, x, turns } = slow(450)
    fireEvent.wheel(root, { deltaY: 100 })
    await pause(400)
    fireEvent.wheel(root, { deltaY: -100 })
    await pause(1200)
    expect(turns).toEqual([1, 0])
    expect(x()).toBe(0)
  })

  it('a strip taken while it waits off its page starts from where it is, even before a native value reports back', async () => {
    const { x } = setup(vi.fn())
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.3 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.3 * W, velocityX: 0 }, true)
    })
    // A native-driven value tells its position only later.
    const later = vi.spyOn(Animated.Value.prototype, 'stopAnimation').mockImplementation(() => {})
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -10, velocityX: 0 })
    })
    expect(x()).toBe(-0.3 * W - 10)
    later.mockRestore()
  })

  it('the caller drawing an earlier page of a run of turns keeps the newest one awaited', async () => {
    const { root, x, turns } = slow(450, 0, 4)
    fireEvent.wheel(root, { deltaY: 100 })
    await pause(400)
    fireEvent.wheel(root, { deltaY: 100 })
    await pause(100) // page 1 is drawn; 2 is still on its way
    await pause(300)
    fireEvent.wheel(root, { deltaY: 100 })
    expect(turns).toEqual([1, 2, 3])
    await pause(1200)
    expect(x()).toBe(-3 * W)
  })

  it('a release that chooses nothing new while a turn is on its way does not ask again', async () => {
    const { x, turns } = slow(300)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.4 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.4 * W, velocityX: 0 }, true)
    })
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -5, velocityX: 0 })
      pan.onEnd?.({ translationX: -5, velocityX: 0 }, true)
    })
    await pause(800)
    expect(turns).toEqual([1])
    expect(x()).toBe(-W)
  })

  it("a native value's late answer from an earlier drag never moves where the next one starts", () => {
    let late: ((v: number) => void) | undefined
    const stop = vi.spyOn(Animated.Value.prototype, 'stopAnimation').mockImplementation((cb) => {
      late = cb ?? undefined
    })
    const { x } = setup(vi.fn())
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.1 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.1 * W, velocityX: 0 }, true) // too short: back to page 0
    })
    const first = late
    act(() => pan.onStart?.({ translationX: 0, velocityX: 0 }))
    act(() => first?.(-50)) // the first drag's answer, arriving now
    act(() => pan.onUpdate?.({ translationX: -10, velocityX: 0 }))
    expect(x()).toBe(-10)
    stop.mockRestore()
  })

  it('a caller that goes to another page by itself while a turn is awaited: the next turn counts from there', async () => {
    const turns: number[] = []
    let goTo: (p: number) => void = () => {}
    function Host() {
      const [pg, setPg] = useState(0)
      goTo = setPg
      return (
        <Pager page={pg} count={5} style={{}} onTurn={(p) => turns.push(p)}>
          {Array.from({ length: 5 }, (_, i) => (
            <View key={i} style={{ width: W }} />
          ))}
        </Pager>
      )
    }
    const r = render(<Host />)
    const root = r.container.firstChild as Laid
    act(() => root.__reactLayoutHandler?.({ nativeEvent: { layout: { width: W, height: 100 } } }))
    fireEvent.wheel(root, { deltaY: 100 }) // asks for page 1; it never comes
    act(() => goTo(3)) // a dot tapped meanwhile
    await pause(400)
    fireEvent.wheel(root, { deltaY: 100 })
    expect(turns).toEqual([1, 4])
  })

  /** A host on page 0 that never draws the pages asked for, whose page count the test sets. */
  function counted(n: number) {
    const turns: number[] = []
    let setCount: (n: number) => void = () => {}
    function Host() {
      const [count, set] = useState(n)
      setCount = set
      return (
        <Pager page={0} count={count} style={{}} onTurn={(p) => turns.push(p)}>
          {Array.from({ length: count }, (_, i) => (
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
    return { root, x, turns, setCount: (c: number) => act(() => setCount(c)) }
  }

  it('a page added while a turn is awaited keeps it awaited: the next turn steps on from it', () => {
    const { root, turns, setCount } = counted(5)
    fireEvent.wheel(root, { deltaY: 100 })
    setCount(6)
    // A swipe (no wheel throttle, no timing to race): it counts from the page awaited.
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.4 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.4 * W, velocityX: 0 }, true)
    })
    expect(turns).toEqual([1, 2])
  })

  it('the page asked for gone while awaited: the strip goes back to the page on screen', async () => {
    const { x, turns, setCount } = counted(2)
    act(() => {
      pan.onStart?.({ translationX: 0, velocityX: 0 })
      pan.onUpdate?.({ translationX: -0.4 * W, velocityX: 0 })
      pan.onEnd?.({ translationX: -0.4 * W, velocityX: 0 }, true)
    })
    expect(turns).toEqual([1])
    setCount(1)
    await pause(400) // short of the wait: the count change itself sends it back
    expect(x()).toBe(0)
  })
})
