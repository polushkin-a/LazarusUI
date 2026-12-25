// How the controls move: springs, Animated values that follow a target on one, and the loops. With "reduce
// motion" on nothing springs or loops: a value is at once where it was going.
import { useEffect, useRef, useSyncExternalStore } from 'react'
import { AccessibilityInfo, Animated, Easing, type EasingFunction, Platform, type ViewStyle } from 'react-native'

/** The springs (mass 1; damping = 2·ratio·√stiffness), the twins of the DOM's `--vsl-sp-*` curves. */
export const SPRING = {
  /** Press, toggles, chips: ratio .6, stiffness 800 (`--vsl-sp-fast`, 360 ms). */
  fast: { stiffness: 800, damping: 33.9, mass: 1, useNativeDriver: false },
  /** Sheets, the tab indicator, a growing member: ratio .8, stiffness 380 (`--vsl-sp-def`, 430 ms). */
  def: { stiffness: 380, damping: 31.2, mass: 1, useNativeDriver: false },
  /** Drawers: ratio .8, stiffness 200 (`--vsl-sp-def`, 600 ms). */
  slow: { stiffness: 200, damping: 22.6, mass: 1, useNativeDriver: false },
} as const

// One listener for the whole app, however many controls ask.
let reduced = false
let unlisten = () => {}
const askers = new Set<() => void>()
const setReduced = (on: boolean) => {
  if (on === reduced) return
  reduced = on
  for (const tell of askers) tell()
}
function subscribe(tell: () => void) {
  if (!askers.size) {
    let live = true
    AccessibilityInfo.isReduceMotionEnabled?.().then(
      (on) => live && setReduced(on),
      () => {},
    )
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduced)
    unlisten = () => {
      live = false
      sub?.remove()
      reduced = false
    }
  }
  askers.add(tell)
  return () => {
    askers.delete(tell)
    if (!askers.size) unlisten()
  }
}

/** The system's "reduce motion" setting, live (iOS / Android settings; `prefers-reduced-motion` on the web). */
export const useReducedMotion = (): boolean =>
  useSyncExternalStore(
    subscribe,
    () => reduced,
    () => false,
  )

/** Sends a value to `toValue`: on a spring, or at once when `still`. */
export function springTo(v: Animated.Value, toValue: number, spring: keyof typeof SPRING, still: boolean) {
  if (still) v.setValue(toValue)
  else Animated.spring(v, { ...SPRING[spring], toValue }).start()
}

/** A springing value where less than nothing makes no sense: a spring to 0 swings a little below it. */
const atLeast0 = (v: Animated.Value) =>
  v.interpolate({ inputRange: [0, 1], outputRange: [0, 1], extrapolateLeft: 'clamp' })

/** An Animated value that springs to `target` whenever that changes. */
export function useSprung(target: number, spring: keyof typeof SPRING = 'fast'): Animated.Value {
  const still = useReducedMotion()
  const v = useRef(new Animated.Value(target)).current
  const to = useRef(target)
  useEffect(() => {
    if (to.current === target) return
    to.current = target
    springTo(v, target, spring, still)
  })
  return v
}

// What springs in a style, and on which spring.
const SHAPE = {
  borderRadius: 'fast',
  borderTopLeftRadius: 'fast',
  borderTopRightRadius: 'fast',
  borderBottomLeftRadius: 'fast',
  borderBottomRightRadius: 'fast',
  flex: 'def',
} as const
const SHAPE_KEYS = Object.keys(SHAPE) as (keyof typeof SHAPE)[]

/** A style whose corners and `flex` spring to their new numbers instead of jumping. One that never changes stays a
 * plain number. */
export function useSprungShape(look: ViewStyle): ViewStyle {
  const still = useReducedMotion()
  const parts = useRef<Partial<Record<keyof typeof SHAPE, { to: number; v?: Animated.Value }>>>({}).current
  const out: Record<string, unknown> = { ...look }
  for (const k of SHAPE_KEYS) {
    const to = look[k]
    const part = parts[k]
    if (typeof to !== 'number') delete parts[k]
    else if (!part) parts[k] = { to }
    else {
      if (part.to !== to) part.v ??= new Animated.Value(part.to)
      if (part.v) out[k] = atLeast0(part.v)
    }
  }
  useEffect(() => {
    for (const k of SHAPE_KEYS) {
      const to = look[k]
      const part = parts[k]
      if (!part?.v || typeof to !== 'number' || part.to === to) continue
      part.to = to
      springTo(part.v, to, SHAPE[k], still)
    }
  })
  return out as ViewStyle
}

/**
 * A looping 0→1 Animated value (keyframe stand-in for the DOM's vslPulse / vslIndet / vslWave). With "reduce motion"
 * on it doesn't loop: it holds `rest`, the frame that reads best standing still. A `native` one runs on the UI thread
 * and goes on while the app is busy: only for `transform`, `opacity` and corners. `easing` is that of a whole turn.
 */
export function useLoop(
  ms: number,
  run = true,
  yoyo = false,
  rest = 0,
  { native = false, easing = Easing.linear }: { native?: boolean; easing?: EasingFunction } = {},
): Animated.Value {
  const v = useRef(new Animated.Value(0)).current
  const still = useReducedMotion()
  useEffect(() => {
    if (!run) return
    if (still) {
      v.setValue(rest)
      return () => v.setValue(0)
    }
    // A browser has no UI thread to hand it to.
    const how = { duration: ms, easing, useNativeDriver: native && Platform.OS !== 'web' }
    const a = Animated.timing(v, { ...how, toValue: 1 })
    const loop = yoyo
      ? Animated.loop(Animated.sequence([a, Animated.timing(v, { ...how, toValue: 0 })]))
      : Animated.loop(a)
    loop.start()
    return () => {
      loop.stop()
      v.setValue(0)
    }
  }, [ms, run, yoyo, rest, still, native, easing, v])
  return v
}
