// A group whose kids are pages one tile-width apart (`GroupNode.pager`). The strip follows the finger, rubber-bands
// past the first / last page, and on release turns the page on 18 % of the width or a flick (else slides back, 280 ms).
// The pan claims the finger after 6 px, before the dashboard pager (12 px), and leaves taps to what's on the page.
//
// The page is the caller's. A turn is reported (`onTurn`) and the strip waits where the finger let go; when the caller
// puts the page on screen the strip glides there, once. A caller that hasn't within half a second (or doesn't listen)
// gets the strip back on the page it shows, so a release always settles on a page the caller chose. While a turn is on
// its way every further one (a swipe, a wheel notch) counts from the page it asked for, and each new choice is
// reported, going back included; a finger holding the strip is never pulled from under it. A host given page turns
// must answer them (draw the page), or the strip waits that half second before it slides back.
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
  children,
}: {
  page: number
  count: number
  style: ViewStyle
  onTurn?: (page: number) => void
  children: ReactNode
}) {
  const [width, setWidth] = useState(0)
  const last = count - 1
  const fit = (p: number) => Math.max(0, Math.min(last, p))
  const pg = fit(page)
  const offset = useRef(new Animated.Value(0)).current
  const start = useRef(0)
  const first = useRef(true)
  // Read by callbacks that outlive a render: the page on screen, the page the strip is headed for (the last one asked
  // for, while its turn is on its way), the width, whether a finger holds the strip, the wait for a reported turn.
  const shown = useRef(pg)
  const aim = useRef(pg)
  const wide = useRef(width)
  const held = useRef(false)
  const pos = useRef(0) // where the strip was last put (a native value reports its own only later)
  const check = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const wait = (t?: ReturnType<typeof setTimeout>) => {
    clearTimeout(check.current)
    check.current = t
  }
  const glide = (to: number) => {
    pos.current = to
    Animated.timing(offset, { toValue: to, duration: GLIDE, easing: EASE, useNativeDriver: NATIVE }).start()
  }
  const put = (to: number) => {
    pos.current = to
    offset.setValue(to)
  }
  const settle = () => {
    aim.current = shown.current
    glide(-shown.current * wide.current)
  }
  useEffect(() => () => clearTimeout(check.current), [])
  useLayoutEffect(() => {
    wide.current = width
  }, [width])
  // At commit, before the paint: the caller's page is on screen, so the wait for it is over.
  useLayoutEffect(() => {
    shown.current = pg
    aim.current = pg
    wait()
  }, [pg])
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
    const asked = aim.current !== shown.current // a turn on its way the caller should hear is off
    wait()
    if (!onTurn || (t === shown.current && !asked)) return settle()
    if (t === shown.current) {
      // Back to the page on screen before the caller drew the one asked for: tell it, and slide back.
      settle()
      return onTurn(t)
    }
    aim.current = t
    wait(
      setTimeout(() => {
        check.current = undefined
        if (!held.current) settle()
      }, WAIT),
    )
    onTurn(t)
  }
  const wheelRef = useWheel((d) => turn(aim.current + d))
  const gesture = Gesture.Pan()
    .minDistance(6)
    .runOnJS(true)
    .onStart(() => {
      wait() // the finger settles the strip now
      held.current = true
      start.current = pos.current
      offset.stopAnimation((v) => {
        start.current = v
        pos.current = v
      })
    })
    .onUpdate((e) => {
      const x = start.current + e.translationX
      const min = -last * wide.current
      put(x > 0 ? x * RUBBER : x < min ? min + (x - min) * RUBBER : x)
    })
    .onEnd((e, ok) => {
      held.current = false
      if (!ok) return settle() // the grid's long-press drag took the finger: no turn
      // From the page the strip is headed for (one asked for and on its way counts), like a wheel notch.
      const from = aim.current
      const d = e.translationX
      const w = wide.current
      const dir = d < -w * COMMIT || e.velocityX < -FLICK ? 1 : d > w * COMMIT || e.velocityX > FLICK ? -1 : 0
      turn(from + dir)
    })
    .onFinalize((_e, ok) => {
      held.current = false
      // A tap (the pan never took the finger): back to the page, unless a reported turn is on its way.
      if (!ok && check.current === undefined) settle()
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
