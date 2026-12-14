import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, View, type ViewInstance } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { EASE, NATIVE } from './spotifyParts'

// Input + motion for the Playlists wall, the Queue and the Steam Friends list (canon "Motion & input").

const SLIDE_MS = 280
const COMMIT = 0.18 // of the tile width
const FLICK = 450 // px/s (the canon's 0.45 px/ms)
const RUBBER = 0.3

const glide = (v: Animated.Value, to: number, ms = SLIDE_MS) =>
  Animated.timing(v, { toValue: to, duration: ms, easing: EASE, useNativeDriver: NATIVE }).start()

/**
 * The wall's pages on a strip, one tile-width apart: the strip follows the finger, rubber-bands past the first /
 * last page, and on release turns the page on 18 % of the width or a flick, else slides back (280 ms). The pan
 * claims the finger after 6 px in any direction — before the dashboard pager (12 px) — and leaves taps to covers.
 */
export function useWallPager(pages: number, width: number) {
  const [at, setAt] = useState(0)
  const pg = Math.min(at, pages - 1)
  const offset = useRef(new Animated.Value(0)).current
  const start = useRef(0)
  useEffect(() => glide(offset, -pg * width), [offset, pg, width])
  const go = (i: number) => setAt(Math.max(0, Math.min(pages - 1, i)))

  const last = pages - 1
  const gesture = Gesture.Pan()
    .minDistance(6)
    .runOnJS(true)
    .onStart(() => {
      start.current = -pg * width
      offset.stopAnimation((v) => {
        start.current = v
      })
    })
    .onUpdate((e) => {
      const x = start.current + e.translationX
      const min = -last * width
      offset.setValue(x > 0 ? x * RUBBER : x < min ? min + (x - min) * RUBBER : x)
    })
    .onEnd((e) => {
      const d = e.translationX
      const dir = d < -width * COMMIT || e.velocityX < -FLICK ? 1 : d > width * COMMIT || e.velocityX > FLICK ? -1 : 0
      const to = Math.max(0, Math.min(last, pg + dir))
      if (to === pg) glide(offset, -pg * width)
      else setAt(to)
    })
    .onFinalize((_e, ok) => {
      if (!ok) glide(offset, -pg * width) // the grid's long-press drag took the finger
    })
  return { pg, go, offset, gesture }
}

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
  useEffect(() => setFade({ start: -at.current > 2, end: -at.current < max - 2 }), [max])
  const to = (v: number, ms: number, then?: () => void) =>
    Animated.timing(off, { toValue: v, duration: ms, easing: EASE, useNativeDriver: false }).start(({ finished }) => {
      if (finished) then?.()
    })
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
  const wheel = (_dir: number, d: number) => to(Math.max(-max, Math.min(0, at.current - d)), 160)
  return { off, fade, gesture, wheel }
}

/** A vertical drag-to-scroll viewport for a list inside a tile (`useDragScroll` + the PC wheel). A plain ScrollView
 * loses the drag to the grid's page swipe; this gesture activates first (6 px vs the pager's 12). */
export function DragScrollY({
  style,
  contentStyle,
  children,
}: {
  style?: object
  contentStyle?: object
  children: ReactNode
}) {
  const [vp, setVp] = useState(0)
  const [content, setContent] = useState(0)
  const scroll = useDragScroll(false, Math.max(0, content - vp), null)
  const wheelRef = useWheel(scroll.wheel, 0)
  return (
    <GestureDetector gesture={scroll.gesture}>
      <View
        ref={wheelRef}
        onLayout={(e) => setVp(e.nativeEvent.layout.height)}
        style={[{ flex: 1, minHeight: 0, overflow: 'hidden' }, style]}
      >
        <Animated.View
          onLayout={(e) => setContent(e.nativeEvent.layout.height)}
          style={[contentStyle, { transform: [{ translateY: scroll.off }] }]}
        >
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  )
}

/** The canon's morphing "starting…" mark: a rounded square that turns and breathes until Spotify confirms. */
export function Spinner({ color, size }: { color: string; size: number }) {
  const v = useRef(new Animated.Value(0)).current
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(v, { toValue: 1, duration: 1600, easing: Easing.inOut(Easing.ease), useNativeDriver: NATIVE }),
    )
    loop.start()
    return () => loop.stop()
  }, [v])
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
