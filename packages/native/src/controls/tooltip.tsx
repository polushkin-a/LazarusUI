// RN twin of the web Tooltip.
import { useEffect, useRef, useState } from 'react'
import { type GestureResponderEvent, Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { mono, ui, useT, rad } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

const HOLD_MS = 500 // a long press, as Pressable times it
const LINGER_MS = 1500 // the bubble outlives the finger that covered it
const SLOP = 10 // px a finger may drift and still be holding
// The touch list holds the point on every platform; a browser's touch event has none of its own.
const finger = ({ nativeEvent: { changedTouches } }: GestureResponderEvent) => ({
  x: changedTouches[0]?.pageX ?? 0,
  y: changedTouches[0]?.pageY ?? 0,
})

/** Tooltip: a hint bubble with an optional shortcut keycap — on hover (web) or long-press (touch). On touch it stays a
 * moment after the finger lifts; a control inside still gets its own press. */
export function Tooltip({
  label,
  shortcut,
  children,
  t: tp,
  ...box
}: {
  label: string
  shortcut?: string
  children: React.ReactNode
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [show, setShow] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const start = useRef({ x: 0, y: 0 })
  const after = (ms: number, on: boolean) => {
    stop()
    timer.current = setTimeout(() => setShow(on), ms)
  }
  const stop = () => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null
  }
  useEffect(() => stop, [])
  // Raw touches, not a press of its own: a Pressable inside takes the press, but touches still bubble up to here.
  const lift = () => (show ? after(LINGER_MS, false) : stop())
  return (
    // Not an accessibility element itself, so the child keeps its own name and role; the bubble is a visual hint.
    <Pressable
      accessible={false}
      tabIndex={-1}
      onHoverIn={() => setShow(true)}
      onHoverOut={() => setShow(false)}
      onTouchStart={(e) => {
        start.current = finger(e)
        after(HOLD_MS, true)
      }}
      onTouchMove={(e) => {
        const { x, y } = finger(e)
        if (!show && Math.hypot(x - start.current.x, y - start.current.y) > SLOP) stop()
      }}
      onTouchEnd={lift}
      onTouchCancel={lift}
      {...handleProps(box)}
      style={[{ alignSelf: 'flex-start' }, boxStyle(box)]}
    >
      {show ? (
        <View
          pointerEvents="none"
          style={{ position: 'absolute', left: '50%', bottom: '100%', width: 0, alignItems: 'center', zIndex: 20 }}
        >
          <View
            style={{
              height: 30,
              paddingHorizontal: 10,
              borderRadius: rad(t, 10),
              backgroundColor: t.s3,
              borderWidth: 1,
              borderColor: t.outline,
              flexDirection: 'row',
              alignItems: 'center',
              marginBottom: 6,
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 10,
              elevation: 6,
            }}
          >
            <Text numberOfLines={1} style={{ ...ui(600), fontSize: 12.5, color: t.on }}>
              {label}
            </Text>
            {shortcut ? (
              <Text style={{ ...mono(600), fontSize: 11, color: t.onVar, marginLeft: 8 }}>{shortcut}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {children}
    </Pressable>
  )
}
