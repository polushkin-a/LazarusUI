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
  const moveTo = (to: number, ms: number) => {
    at.current = to
    Animated.timing(shift, {
      toValue: to,
      duration: ms,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: NATIVE,
    }).start()
  }
  const follow0 = () => {
    const y = ys.current[idx]
    if (y == null || held.current) return
    const to = Math.min(0, height * anchor - y)
    if (first.current) {
      first.current = false
      at.current = to
      shift.setValue(to)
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
      clearTimeout(resume.current)
      start.current = at.current
      shift.stopAnimation((v) => {
        start.current = v
      })
    })
    .onUpdate((e) => {
      const y = start.current + e.translationY
      const min = lowest()
      at.current = y > 0 ? y * RUBBER : y < min ? min + (y - min) * RUBBER : y
      shift.setValue(at.current)
    })
    .onEnd((e) => release(e.velocityY))
    .onFinalize((_e, ok) => {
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
