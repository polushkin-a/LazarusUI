// A column that follows one of its children (`GroupNode.follow`): the lyrics' scroll. The child's top sits at `anchor`
// of the tile's height — it glides there when the child changes and jumps on a new `key` (a new song). A finger drags
// the column (claiming it past 8 px, before a dashboard pager's 12) and a flick coasts; 3 s after letting go it follows
// again.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, Platform, View, type ViewStyle } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'

const NATIVE = Platform.OS !== 'web'
/** Dragging past the first / last child moves the column this share of the finger. */
const RUBBER = 0.3

export function Follow({
  follow,
  height,
  style,
  children,
}: {
  follow: { i: number; anchor: number; key: string; pad: number }
  /** The tile's height. */
  height: number
  style: ViewStyle
  children: ReactNode[]
}) {
  const { i: idx, anchor, key, pad } = follow
  // Child tops, kept across keys: onLayout fires only when a child moves, and on native it can land before the effects.
  const ys = useRef<number[]>([])
  const colH = useRef(0)
  const shift = useRef(new Animated.Value(0)).current
  const at = useRef(0)
  const [laidOut, setLaidOut] = useState(0)
  const first = useRef(true)
  const seen = useRef(key)
  if (seen.current !== key) {
    seen.current = key
    first.current = true
  }
  const held = useRef(false)
  const resume = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(resume.current), [])
  // Whether a glide is under way (only the value knows where the column is then), whether a held column's start is
  // known, which grab is on, and whether a finger is down.
  const gliding = useRef(false)
  const known = useRef(true)
  const grab = useRef(0)
  const down = useRef(false)
  const put = (to: number) => {
    at.current = to
    gliding.current = false
    shift.setValue(to)
  }
  const moveTo = (to: number, ms: number) => {
    at.current = to
    gliding.current = true
    Animated.timing(shift, {
      toValue: to,
      duration: ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start(({ finished }) => {
      if (finished) gliding.current = false
    })
  }
  const follow0 = () => {
    const y = ys.current[idx]
    if (y == null || held.current) return
    const to = Math.min(0, height * anchor - y)
    if (first.current) {
      first.current = false
      put(to)
    } else moveTo(to, 480)
  }
  const latest = useRef(follow0)
  latest.current = follow0
  useEffect(follow0, [idx, laidOut, height, key])
  const start = useRef(0)
  const lowest = () => Math.min(0, height - colH.current - pad)
  const release = (vy: number) => {
    moveTo(Math.max(lowest(), Math.min(0, at.current + vy * 0.2)), 420)
    clearTimeout(resume.current)
    resume.current = setTimeout(() => {
      held.current = false
      latest.current()
    }, 3000)
  }
  const drag = Gesture.Pan()
    .minDistance(8)
    .runOnJS(true)
    .onStart(() => {
      held.current = true
      down.current = true
      clearTimeout(resume.current)
      const mine = ++grab.current
      // At rest the column is where it was put; mid-glide only the value knows, and a native one tells it a moment
      // later: until then the finger's moves wait (they add up from the start, so none is lost). At rest the answer is
      // ignored: a native one reads the value from before this grab's first moves.
      const sure = !gliding.current
      known.current = sure
      start.current = at.current
      shift.stopAnimation((v) => {
        if (sure || grab.current !== mine || !down.current) return
        start.current = v
        at.current = v
        known.current = true
        gliding.current = false
      })
    })
    .onUpdate((e) => {
      if (!known.current) return
      const y = start.current + e.translationY
      const min = lowest()
      put(y > 0 ? y * RUBBER : y < min ? min + (y - min) * RUBBER : y)
    })
    .onEnd((e) => {
      down.current = false
      release(e.velocityY)
    })
    .onFinalize((_e, ok) => {
      down.current = false
      if (!ok && held.current) release(0)
    })
  return (
    <GestureDetector gesture={drag}>
      <View style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}>
        <Animated.View
          onLayout={(e) => {
            colH.current = e.nativeEvent.layout.height
          }}
          style={[style, { transform: [{ translateY: shift }] }]}
        >
          {children.map((c, i) => (
            <View
              key={i}
              onLayout={(e) => {
                ys.current[i] = e.nativeEvent.layout.y
                if (i === idx) setLaidOut((n) => n + 1)
              }}
            >
              {c}
            </View>
          ))}
        </Animated.View>
      </View>
    </GestureDetector>
  )
}
