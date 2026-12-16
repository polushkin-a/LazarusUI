// Motion and input shared by the flow renderer: the canon easing, the PC wheel, drag-to-scroll, the playing
// equaliser and the "starting…" spinner (canon "Motion & input").
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, View, type ViewInstance } from 'react-native'
import { Gesture } from 'react-native-gesture-handler'

export const NATIVE = Platform.OS !== 'web'
const WEB = !NATIVE
/** The canon's cubic-bezier(.2,.8,.2,1): page slides, rubber-band returns. */
export const EASE = Easing.bezier(0.2, 0.8, 0.2, 1)

/** The PC's mouse wheel on a tile (web only): `step(±1, delta px)` per notch, at most every `every` ms (0 = every
 * event, for smooth scrolling). Returns the ref to put on the View that takes the wheel; the page itself doesn't
 * scroll while the pointer is over it. */
export function useWheel(step: (dir: number, delta: number) => void, every = 380) {
  const ref = useRef<ViewInstance>(null)
  const latest = useRef(step)
  latest.current = step
  useEffect(() => {
    const el = ref.current as unknown as HTMLElement | null
    if (NATIVE || !el?.addEventListener) return
    let last = 0
    const on = (e: WheelEvent) => {
      e.preventDefault()
      e.stopPropagation()
      const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY
      const now = Date.now()
      if ((every && Math.abs(d) < 8) || now - last < every) return
      last = now
      latest.current(d > 0 ? 1 : -1, d)
    }
    el.addEventListener('wheel', on, { passive: false })
    return () => el.removeEventListener('wheel', on)
  }, [every])
  return ref
}

/**
 * Drag-to-scroll for the queue along one axis (`max` = how far it can go). It follows the finger, rubber-bands
 * at .35 past either end, and on release coasts (friction .995 / ms ≈ 200 ms of the flick's speed); running off an
 * end it overshoots up to 36 px in 160 ms, then springs back (520 ms). `reset` changing (a new song) glides back
 * to the start. `fade` says which edges to fade. JS-driven (the fades need the value).
 */
export function useDragScroll(horizontal: boolean, max: number, reset: unknown) {
  const off = useRef(new Animated.Value(0)).current // the content's translate: 0 … −max
  const at = useRef(0)
  const start = useRef(0)
  const maxRef = useRef(max)
  maxRef.current = max
  // Which edges fade: the start once scrolled, the end while there's more — re-rendered only when one flips.
  const [fade, setFade] = useState({ start: false, end: max > 2 })
  useEffect(() => {
    const id = off.addListener(({ value }) => {
      at.current = value
      const f = { start: -value > 2, end: -value < maxRef.current - 2 }
      setFade((o) => (o.start === f.start && o.end === f.end ? o : f))
    })
    return () => off.removeListener(id)
  }, [off])
  useEffect(() => {
    setFade({ start: -at.current > 2, end: -at.current < max - 2 })
    // Less to scroll (a song gone from the queue, a bigger tile): from past the new end back to it.
    if (at.current < -max) to(-max, 520)
  }, [max])
  // Where the wheel's glide is headed: a run of notches (a trackpad sends one every frame) adds up from there, not from
  // where the glide has got to, so every px of input scrolls. Anything else moving the content forgets it.
  const wheelTo = useRef<number | null>(null)
  const to = (v: number, ms: number, then?: () => void) => {
    wheelTo.current = null
    Animated.timing(off, { toValue: v, duration: ms, easing: EASE, useNativeDriver: false }).start(({ finished }) => {
      if (finished) then?.()
    })
  }
  useEffect(() => to(0, 520), [reset]) // only a new `reset` scrolls back
  const settle = (v: number) => {
    const lo = -max
    const dest = at.current + v * 200 // v in px/ms, friction .995/ms → ~200 ms of it
    if (at.current > 0 || at.current < lo) return to(at.current > 0 ? 0 : lo, 520)
    if (dest <= 0 && dest >= lo) return Math.abs(v) < 0.05 ? undefined : to(dest, 600)
    const edge = dest > 0 ? 0 : lo
    const over = Math.min(36, Math.abs(dest - edge) * 0.2) * (dest > 0 ? 1 : -1)
    to(edge + over, 160, () => to(edge, 520))
  }
  const gesture = Gesture.Pan()
    .minDistance(6)
    .runOnJS(true)
    .onStart(() => {
      wheelTo.current = null
      off.stopAnimation()
      start.current = at.current
    })
    .onUpdate((e) => {
      const v = start.current + (horizontal ? e.translationX : e.translationY)
      const lo = -max
      off.setValue(v > 0 ? v * 0.35 : v < lo ? lo + (v - lo) * 0.35 : v)
    })
    .onEnd((e) => settle((horizontal ? e.velocityX : e.velocityY) / 1000))
    .onFinalize((_e, ok) => {
      if (!ok) settle(0)
    })
  const wheel = (_dir: number, d: number) => {
    const dest = Math.max(-max, Math.min(0, (wheelTo.current ?? at.current) - d))
    to(dest, 160, () => {
      wheelTo.current = null
    })
    wheelTo.current = dest
  }
  return { off, fade, gesture, wheel }
}

/** The canon's morphing "starting…" mark: a rounded square that turns and breathes until Spotify confirms. */
export function Spinner({ color, size }: { color: string; size: number }) {
  const v = useRef(new Animated.Value(0)).current
  const still = useStill() // Reduce Motion: it rests as a plain square (the text beside it says "starting…")
  useEffect(() => {
    if (still) return
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: NATIVE }),
    )
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [v, still])
  return (
    <Animated.View
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        backgroundColor: color,
        transform: [
          { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
          { scale: v.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 0.86, 1] }) },
        ],
      }}
    />
  )
}

/** A 0→1 value looping every `ms` while `run` — native's stand-in for a web CSS keyframe (the web keeps its CSS
 * animation, so nothing ticks in JS there). Native driver: it runs off the JS thread. */
function useLoop(ms: number, run: boolean): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    if (WEB || !run || ms <= 0) return
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: ms, easing: Easing.linear, useNativeDriver: true }),
    )
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [v, ms, run])
  return v
}

// lzEq's curve sampled over one cycle — .35 → 1 → .35, eased — so a linear loop can start at any phase.
const EQ_STEPS = Array.from({ length: 13 }, (_, i) => i / 12)
const eqAt = (x: number) => 0.35 + 0.65 * (0.5 - 0.5 * Math.cos(2 * Math.PI * x))

// Reduce Motion (the OS setting), shared, so a part mounted later starts from the known answer instead of moving for a
// frame. Native listens for the app's whole life (asked once at start, then told of every change). The web listens
// while something is on screen and, with nothing, reads its media query on the spot; one listener matters there too,
// as react-native-web keys listeners by the handler's source text (alike handlers overwrite one another). The calls
// are optional: a host or test double may leave them out.
const MEDIA =
  WEB && typeof window !== 'undefined' && typeof window.matchMedia === 'function'
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null
let reduce = MEDIA?.matches ?? false
const watchers = new Set<() => void>()
const setReduce = (v: boolean) => {
  if (v === reduce) return
  reduce = v
  for (const w of watchers) w()
}
/** Listens from now on; the first answer counts only if no change came after the question. */
function listen() {
  let changed = false
  const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', (v: boolean) => {
    changed = true
    setReduce(v)
  })
  const asked = { live: true }
  AccessibilityInfo.isReduceMotionEnabled?.()?.then(
    (v) => {
      if (asked.live && !changed) setReduce(v)
    },
    () => {},
  )
  return () => {
    asked.live = false
    sub?.remove()
  }
}
if (NATIVE) listen() // (a web page without the media query, e.g. a server render, just moves)
let quit: (() => void) | undefined
function watch(w: () => void) {
  watchers.add(w)
  if (MEDIA && watchers.size === 1) {
    setReduce(MEDIA.matches)
    quit = listen()
  }
  return () => {
    watchers.delete(w)
    if (!watchers.size) {
      quit?.()
      quit = undefined
    }
  }
}
const now = () => (MEDIA && !watchers.size ? MEDIA.matches : reduce)

/** Reduce Motion (the OS setting), followed while it changes. */
export function useStill(): boolean {
  return useSyncExternalStore(watch, now, () => false)
}

/** One equalizer bar: scaleY .35 → 1 → .35 from the bottom (canon lzEq); `delay` offsets its cycle. Reduce Motion:
 * it holds at the height its offset gives it, so the three still read as an equalizer. */
function EqBar({ color, ms, delay }: { color: string; ms: number; delay: number }) {
  const still = useStill()
  const v = useLoop(ms, !still)
  const base = { width: 3, height: 11, borderRadius: 2, backgroundColor: color, transformOrigin: 'bottom' } as const
  if (still) return <View style={{ ...base, transform: [{ scaleY: eqAt(delay / ms) }] }} />
  if (WEB) return <View style={{ ...base, animation: `lzEq ${ms}ms ease-in-out ${-delay}ms infinite` } as object} />
  const p = delay / ms // start part-way through, like the web's negative animation-delay
  const scaleY = v.interpolate({ inputRange: EQ_STEPS, outputRange: EQ_STEPS.map((x) => eqAt((x + p) % 1)) })
  return <Animated.View style={[base, { transform: [{ scaleY }] }]} />
}

/** The three animated "playing" equalizer bars. */
export function Equalizer({ color }: { color: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 11 }}>
      <EqBar color={color} ms={800} delay={0} />
      <EqBar color={color} ms={600} delay={200} />
      <EqBar color={color} ms={1000} delay={500} />
    </View>
  )
}
