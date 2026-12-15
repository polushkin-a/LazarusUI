// A group whose kids are pages one tile-width apart (`GroupNode.pager`). The strip follows the finger, rubber-bands
// past the first / last page, and on release turns the page on 18 % of the width or a flick (else slides back, 280 ms).
// The pan claims the finger after 6 px, before the dashboard pager (12 px), and leaves taps to what's on the page.
//
// The page is the caller's. A turn is reported (`onTurn`) and the strip waits where the finger let go; when the caller
// puts the page on screen the strip glides there, once. A caller that hasn't within `wait` (half a second by default),
// or doesn't listen, gets the strip back on the page it shows, so a release always settles on a page the caller chose.
// While a turn is on its way every further one (a swipe, a wheel notch) counts from the page it asked for, each new
// choice is reported once (going back included), and the caller drawing an earlier page of a run keeps the newest
// awaited; a finger holding the strip is never pulled from under it. A host given page turns must answer them (draw the
// page), or the strip waits that long before it slides back; and while a turn is awaited its pages keep their places
// (pages may be added after them, or the one asked for removed).
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Animated, View, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { EASE, NATIVE, useWheel } from './motion'

const COMMIT = 0.18
const FLICK = 450 // px/s (the canon's 0.45 px/ms)
const RUBBER = 0.3
const GLIDE = 280
const WAIT = 500 // how long a reported turn has to reach the screen (a slow device's render included)

export function Pager({
  page,
  count,
  style,
  onTurn,
  wait: within = WAIT,
  children,
}: {
  page: number
  count: number
  style: ViewStyle
  onTurn?: (page: number) => void
  /** How long a reported turn has to reach the screen before the strip slides back (ms; a host that answers turns
   * asynchronously sets what it needs). A change counts from the next turn: one already awaited keeps its wait. */
  wait?: number
  children: ReactNode
}) {
  // setTimeout fires at once on NaN, ≤ 0 or past 2^31−1 ms. None of those means "don't wait": NaN and ≤ 0 get the
  // default, and a longer wait is clamped to the longest setTimeout holds.
  const patience = Number.isFinite(within) && within > 0 ? Math.min(within, 2 ** 31 - 1) : WAIT
  const [width, setWidth] = useState(0)
  const last = count - 1
  const fit = (p: number) => Math.max(0, Math.min(last, p))
  const pg = fit(page)
  const offset = useRef(new Animated.Value(0)).current
  const start = useRef(0)
  const first = useRef(true)
  // Read by callbacks that outlive a render: the page on screen, the page the strip is headed for (the newest one asked
  // for, while it is on its way), the width, whether a finger holds the strip (and which drag), where the strip was
  // last put (a native value tells its own only later), the wait for the page asked for.
  const shown = useRef(pg)
  const aim = useRef(pg)
  const wide = useRef(width)
  const held = useRef(false)
  const drag = useRef(0)
  const pos = useRef(0)
  const check = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const run = useRef<number[]>([]) // the pages asked for while waiting, in order
  const wait = (t?: ReturnType<typeof setTimeout>) => {
    clearTimeout(check.current)
    check.current = t
    if (!t) run.current = []
  }
  const gliding = useRef(false)
  const known = useRef(true) // a held strip's start is known
  const glide = (to: number) => {
    pos.current = to
    gliding.current = true
    Animated.timing(offset, { toValue: to, duration: GLIDE, easing: EASE, useNativeDriver: NATIVE }).start(
      ({ finished }) => {
        if (finished) gliding.current = false
      },
    )
  }
  const put = (to: number) => {
    pos.current = to
    gliding.current = false
    offset.setValue(to)
  }
  /** Back to the page on screen (a turn on its way keeps going: its page glides in when drawn). */
  const rest = () => glide(-shown.current * wide.current)
  const pending = () => aim.current !== shown.current
  useEffect(() => () => clearTimeout(check.current), [])
  useLayoutEffect(() => {
    wide.current = width
  }, [width])
  // At commit, before the paint. A new page on screen: the one asked for ends the wait; an earlier one of a run of
  // turns keeps the newest awaited; any other (the caller turned by itself) is where the strip is headed now, nothing
  // asked for awaited any more. A new page count alone ends the wait only if the page asked for is gone, and then the
  // strip goes back to the page on screen.
  useLayoutEffect(() => {
    const moved = shown.current !== pg
    shown.current = pg
    if (!moved) {
      if (aim.current <= last) return
      aim.current = pg
      wait()
      if (!held.current) rest()
      return
    }
    if (pg !== aim.current && check.current !== undefined && run.current.includes(pg) && aim.current <= last) return
    aim.current = pg
    wait()
  }, [pg, last])
  useEffect(() => {
    // Until it has a width the strip only snaps, so one that mounts on a later page doesn't slide there. A finger on
    // the strip keeps it: its release settles it.
    if (first.current) {
      if (width) first.current = false
      put(-pg * width)
    } else if (!held.current) glide(-pg * width)
  }, [pg, width])
  const turn = (to: number) => {
    const t = fit(to)
    if (!onTurn) return rest()
    // Nothing new: keep waiting for the page asked for, or back to the one on screen.
    if (t === aim.current) return pending() ? undefined : rest()
    aim.current = t
    if (t === shown.current) {
      wait() // back to the page on screen: nothing to wait for, but the caller hears it
      rest()
    } else {
      const asked = [...run.current, t]
      wait(
        setTimeout(() => {
          wait()
          aim.current = shown.current // the caller didn't draw it: the page on screen it is
          if (!held.current) rest()
        }, patience),
      )
      run.current = asked
    }
    onTurn(t)
  }
  const wheelRef = useWheel((d) => turn(aim.current + d))
  const gesture = Gesture.Pan()
    .minDistance(6)
    .runOnJS(true)
    .onStart(() => {
      held.current = true
      const mine = ++drag.current
      // At rest the strip is where it was put; mid-glide only the value knows, and a native one tells it a moment
      // later: until then the finger's moves wait (they add up from the start, so none is lost). At rest the answer
      // is ignored: a native one reads the value as it was before this drag's first moves, which would undo them.
      const sure = !gliding.current
      known.current = sure
      start.current = pos.current
      offset.stopAnimation((v) => {
        if (sure || drag.current !== mine || !held.current) return // at rest, or an earlier drag's answer
        start.current = v
        pos.current = v // where it stopped: a release before the next move leaves it there
        known.current = true
        gliding.current = false
      })
    })
    .onUpdate((e) => {
      if (!known.current) return
      const x = start.current + e.translationX
      const min = -last * wide.current
      put(x > 0 ? x * RUBBER : x < min ? min + (x - min) * RUBBER : x)
    })
    .onEnd((e, ok) => {
      held.current = false
      if (!ok) return rest() // the grid's long-press drag took the finger: nothing new
      // From the page the strip is headed for (one asked for and on its way counts), like a wheel notch.
      const d = e.translationX
      const w = wide.current
      const dir = d < -w * COMMIT || e.velocityX < -FLICK ? 1 : d > w * COMMIT || e.velocityX > FLICK ? -1 : 0
      turn(aim.current + dir)
    })
    .onFinalize((_e, ok) => {
      held.current = false
      // A tap (the pan never took the finger): back to the page, unless a turn is on its way.
      if (!ok && !pending()) rest()
    })
  return (
    <GestureDetector gesture={gesture}>
      <View
        ref={wheelRef}
        style={[style, { overflow: 'hidden' }]}
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      >
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: count * width,
            flexDirection: 'row',
            transform: [{ translateX: offset }],
          }}
        >
          {children}
        </Animated.View>
      </View>
    </GestureDetector>
  )
}
