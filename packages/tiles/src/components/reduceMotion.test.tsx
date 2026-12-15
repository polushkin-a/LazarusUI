import { spanPx } from '@lazarus-ui/core'
import { getTheme } from '@lazarus-ui/native'
import { act, render } from '@testing-library/react'
import { AccessibilityInfo, Animated } from 'react-native'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { frameTile } from '../engine'
import { SAMPLE_KINDS as KINDS } from '../samples'
import { Animate } from './flowParts'
import { Equalizer, Spinner } from './motion'
import { Skeleton, Spin } from './tiles/weatherParts'
import { SizedTile } from './SizedTile'

// Reduce Motion (the OS setting) is one shared answer: every moving part follows it while it changes, a part mounted
// later starts from it, and no loop outlives its part.

let change: ((on: boolean) => void) | undefined
let subs = 0
/** Loops started and not stopped. */
const running = new Set<object>()

beforeEach(() => {
  change = undefined
  subs = 0
  vi.spyOn(AccessibilityInfo, 'addEventListener').mockImplementation(((_: string, fn: (on: boolean) => void) => {
    subs++
    change = fn
    return { remove: () => {} }
  }) as never)
  const loop = Animated.loop
  vi.spyOn(Animated, 'loop').mockImplementation((...a: Parameters<typeof Animated.loop>) => {
    const l = loop(...a)
    return {
      ...l,
      start: (cb) => {
        running.add(l)
        l.start(cb)
      },
      stop: () => {
        running.delete(l)
        l.stop()
      },
    }
  })
})
afterEach(() => {
  vi.restoreAllMocks()
  running.clear()
})

const turn = (on: boolean) => act(() => change?.(on))
const bars = (c: HTMLElement) => [...(c.firstChild as HTMLElement).children] as HTMLElement[]

describe('Reduce Motion', () => {
  it('many equalizers share one subscription, and one mounted after the switch starts still', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const first = render(
      <>
        <Equalizer color="red" />
        <Equalizer color="red" />
      </>,
    )
    await act(async () => {})
    expect(subs).toBe(1)
    turn(true)
    // Its very first render, before any answer could come back: already still.
    const later = render(<Equalizer color="red" />)
    for (const b of bars(later.container)) expect(b.style.animation).toBe('')
    for (const b of [...first.container.querySelectorAll<HTMLElement>('div > div')]) expect(b.style.animation).toBe('')
    turn(false)
    for (const b of bars(later.container)) expect(b.style.animation).toMatch(/lzEq/)
  })

  it('a spinner stops when Reduce Motion comes on and starts again when it goes off', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    render(<Animate anim="spin" />)
    await act(async () => {})
    expect(running.size).toBe(1)
    turn(true)
    expect(running.size).toBe(0)
    turn(false)
    expect(running.size).toBe(1)
  })

  it('a loading placeholder breathes whatever the setting', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    render(<Animate anim="skel" />)
    await act(async () => {})
    turn(true)
    expect(running.size).toBe(1)
  })

  it('a part gone before the setting is known leaves no loop running', async () => {
    let answer: (on: boolean) => void = () => {}
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(
      new Promise<boolean>((ok) => {
        answer = ok
      }),
    )
    const r = render(<Animate anim="eq" />)
    expect(running.size).toBe(1) // it moves meanwhile (the web knows the setting already: off)
    r.unmount()
    await act(async () => answer(false))
    expect(running.size).toBe(0)
  })

  it('a scrolling text ends in an ellipsis once Reduce Motion comes on', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const box = { width: spanPx(1, 52), height: spanPx(1, 52) }
    const f = frameTile(KINDS.value, box.width, box.height, {
      cell: 52,
      d: { label: 'CPU power / voltage', val: '87', u: 'W' },
    })
    const strip = (c: HTMLElement) => c.querySelector('[style*="width: 10000px"]')
    const { container } = render(<SizedTile t={getTheme('palenight', 'dark')} box={box} frame={f} />)
    await act(async () => {})
    expect(strip(container)).toBeTruthy()
    turn(true)
    expect(strip(container)).toBeNull()
  })

  it('a late first answer from an earlier subscription never overrides the current one', async () => {
    let late: (on: boolean) => void = () => {}
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled')
      .mockReturnValueOnce(
        new Promise<boolean>((ok) => {
          late = ok
        }),
      )
      .mockResolvedValue(false)
    render(<Equalizer color="red" />).unmount()
    const { container } = render(<Equalizer color="red" />)
    await act(async () => {})
    await act(async () => late(true))
    for (const b of bars(container)) expect(b.style.animation).toMatch(/lzEq/)
  })

  it("Spotify's starting mark stops turning under Reduce Motion and rests square", async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    render(<Spinner color="red" size={16} />)
    await act(async () => {})
    expect(running.size).toBe(1)
    turn(true)
    expect(running.size).toBe(0)
  })

  it("the weather's sync glyph goes back to its rest pose when Reduce Motion comes on", async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const { container } = render(<Spin color="red" />)
    const glyph = container.firstChild as HTMLElement
    await act(() => new Promise((ok) => setTimeout(ok, 300)))
    turn(true)
    expect(glyph.style.transform).toBe('rotate(0deg)')
  })
})

describe('Moving parts, whatever the setting', () => {
  it('a placeholder waits for its stagger once, then keeps its rhythm (a row of them stays a wave)', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    let waits = 0
    const delay = Animated.delay
    vi.spyOn(Animated, 'delay').mockImplementation((ms: number) => {
      const d = delay(ms)
      return {
        ...d,
        start: (cb) => {
          waits++
          d.start(cb)
        },
      }
    })
    render(<Animate anim="skel" delay={40} dur={80} />)
    await act(() => new Promise((ok) => setTimeout(ok, 500)))
    expect(waits).toBe(1)
  })

  it('a scrolling text that stops for Reduce Motion starts from its beginning when it may move again', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    // The value the text scrolls by: the one a timing towards a negative offset drives.
    let scroll: Animated.Value | undefined
    const timing = Animated.timing
    vi.spyOn(Animated, 'timing').mockImplementation((v, c) => {
      if (typeof c.toValue === 'number' && c.toValue < 0) scroll = v as Animated.Value
      return timing(v, c)
    })
    const box = { width: spanPx(1, 52), height: spanPx(1, 52) }
    const f = frameTile(KINDS.value, box.width, box.height, {
      cell: 52,
      d: { label: 'CPU power / voltage', val: '87', u: 'W' },
    })
    const { container } = render(<SizedTile t={getTheme('palenight', 'dark')} box={box} frame={f} />)
    const text = () => container.querySelector<HTMLElement>('[style*="width: 10000px"] > *')
    const laid = text() as HTMLElement & { __reactLayoutHandler?: (e: object) => void }
    act(() => laid.__reactLayoutHandler?.({ nativeEvent: { layout: { width: 400, height: 20 } } }))
    expect(scroll).toBeTruthy()
    act(() => scroll?.setValue(-40)) // part-way through its scroll
    expect(text()?.style.transform).toMatch(/translateX\(-40px\)/)
    turn(true)
    turn(false)
    expect(text()?.style.transform).toMatch(/translateX\(0px\)/)
  })

  it('a host without the Reduce Motion calls still draws its moving parts', () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockReturnValue(undefined as never)
    expect(() => render(<Equalizer color="red" />)).not.toThrow()
  })
})

describe('Status dots', () => {
  it('a "playing" / "in game" dot stops breathing under Reduce Motion and rests lit; a placeholder breathes on', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const { container } = render(<Animate anim="live" />)
    await act(async () => {})
    expect(running.size).toBe(1)
    turn(true)
    expect(running.size).toBe(0)
    expect((container.firstChild as HTMLElement).style.opacity).toBe('1')
    render(<Animate anim="skel" />)
    expect(running.size).toBe(1)
  })

  it('Reduce Motion going off, a resting dot starts breathing from lit (no drop to half-faded)', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { container } = render(<Animate anim="live" />)
    await act(async () => {})
    const opacity = () => (container.firstChild as HTMLElement).style.opacity
    expect(opacity()).toBe('1')
    turn(false)
    expect(running.size).toBe(1)
    expect(opacity()).toBe('1')
  })

  it('a row of them keeps its wave: a status dot honours its delay like a placeholder', async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    const delay = vi.spyOn(Animated, 'delay')
    render(<Animate anim="live" delay={120} />)
    render(<Animate anim="skel" delay={240} />)
    expect(delay.mock.calls.map(([ms]) => ms)).toEqual([120, 240])
  })
})

describe('Loading placeholders', () => {
  it("breathe whatever the setting: the weather's skeleton like every other", async () => {
    vi.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    let started = 0
    const sequence = Animated.sequence
    vi.spyOn(Animated, 'sequence').mockImplementation((a) => {
      const q = sequence(a)
      return {
        ...q,
        start: (cb) => {
          started++
          q.start(cb)
        },
      }
    })
    render(<Equalizer color="red" />) // something on screen that knows the setting
    turn(true)
    const box = { flex: null, w: 40, h: 10, r: 4, delay: 0 }
    render(<Skeleton sk={{ dir: 'column', ai: 'stretch', gap: 4, boxes: [box, { ...box, delay: 120 }] }} bg="red" />)
    await act(async () => {})
    expect(started).toBe(2)
  })
})

describe('Reduce Motion on the web, with nothing on screen', () => {
  it('is read from the media query at that moment, not remembered from earlier', async () => {
    const media = { matches: false, addEventListener() {}, removeEventListener() {} }
    vi.stubGlobal('matchMedia', () => media)
    vi.resetModules()
    const { Equalizer: Eq } = await import('./motion')
    render(<Eq color="red" />).unmount()
    media.matches = true
    // Its very first render, before any answer could come back.
    const { container } = render(<Eq color="red" />)
    for (const b of bars(container)) expect(b.style.animation).toBe('')
    vi.unstubAllGlobals()
  })
})

describe('Reduce Motion on native', () => {
  // motion.tsx loaded as on a phone: its own copy, with the platform said to be iOS.
  async function onNative() {
    vi.resetModules()
    vi.doMock('react-native', async () => {
      const rn = await vi.importActual<typeof import('react-native')>('react-native')
      return { ...rn, Platform: { ...rn.Platform, OS: 'ios' } }
    })
    const rn = await import('react-native')
    return rn.AccessibilityInfo
  }
  async function probe() {
    const { useStill } = await import('./motion')
    return function Probe() {
      return <span>{String(useStill())}</span>
    }
  }
  afterEach(() => {
    vi.doUnmock('react-native')
    vi.resetModules()
  })

  it('asks at start, so the very first part already knows', async () => {
    const A = await onNative()
    vi.spyOn(A, 'isReduceMotionEnabled').mockResolvedValue(true)
    const Probe = await probe()
    await act(async () => {})
    const { container } = render(<Probe />)
    expect(container.textContent).toBe('true')
  })

  it('hears a change made while nothing was on screen, so the next part starts from it', async () => {
    const A = await onNative()
    let told: (on: boolean) => void = () => {}
    vi.spyOn(A, 'isReduceMotionEnabled').mockResolvedValue(false)
    // A listener removed hears nothing more, as on a device.
    vi.spyOn(A, 'addEventListener').mockImplementation(((_: string, fn: (on: boolean) => void) => {
      let live = true
      told = (on) => live && fn(on)
      return {
        remove: () => {
          live = false
        },
      }
    }) as never)
    const Probe = await probe()
    await act(async () => {})
    render(<Probe />).unmount()
    told(true) // the user turns it on in Settings while no tile is on screen
    const { container } = render(<Probe />)
    expect(container.textContent).toBe('true')
  })
})

describe('Reduce Motion on a web page without the media query (a server render)', () => {
  it('moves: react-native-web answers "reduce" there, which would hold everything still', async () => {
    vi.stubGlobal('matchMedia', undefined)
    vi.resetModules()
    const { AccessibilityInfo: A } = await import('react-native')
    vi.spyOn(A, 'isReduceMotionEnabled').mockResolvedValue(true)
    const { useStill } = await import('./motion')
    function Probe() {
      return <span>{String(useStill())}</span>
    }
    const { container } = render(<Probe />)
    await act(async () => {})
    expect(container.textContent).toBe('false')
    vi.unstubAllGlobals()
  })
})
