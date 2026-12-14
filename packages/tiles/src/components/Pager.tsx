// A group whose kids are pages one tile-width apart (`GroupNode.pager`). The strip follows the finger, rubber-bands
// past the first / last page, and on release turns the page on 18 % of the width or a flick (else slides back, 280 ms).
// The pan claims the finger after 6 px, before the dashboard pager (12 px), and leaves taps to what's on the page. The
// page is the caller's: a turn is reported (`onTurn`) and the strip glides to the page that comes back; a caller that
// doesn't turn (or doesn't listen) gets the strip back on its page, so a release always settles on one.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, View, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { EASE, NATIVE, useWheel } from './motion'

const COMMIT = 0.18
const FLICK = 450 // px/s (the canon's 0.45 px/ms)
const RUBBER = 0.3

const glide = (v: Animated.Value, to: number) =>
  Animated.timing(v, { toValue: to, duration: 280, easing: EASE, useNativeDriver: NATIVE }).start()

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
  const pg = Math.max(0, Math.min(page, count - 1))
  const offset = useRef(new Animated.Value(0)).current
  const start = useRef(0)
  const first = useRef(true)
  // The page as last drawn, and the check after a reported turn: read after the caller had its chance to turn.
  const drawn = useRef(pg)
  drawn.current = pg
  const check = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(check.current), [])
  useEffect(() => {
    if (first.current) {
      first.current = false
      offset.setValue(-pg * width)
    } else glide(offset, -pg * width)
  }, [offset, pg, width])
  const last = count - 1
  const turn = (to: number) => {
    const t = Math.max(0, Math.min(last, to))
    if (t === pg || !onTurn) return glide(offset, -pg * width)
    onTurn(t)
    // A caller that turns draws the new page and the effect above glides there; one that doesn't leaves the strip
    // where the finger let go, so once it has had its chance, back to the page we're on.
    const was = pg
    clearTimeout(check.current)
    check.current = setTimeout(() => {
      if (drawn.current === was) glide(offset, -was * width)
    }, 0)
  }
  const wheelRef = useWheel((d) => turn(pg + d))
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
      turn(pg + dir)
    })
    .onFinalize((_e, ok) => {
      if (!ok) glide(offset, -pg * width) // the grid's long-press drag took the finger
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
