// RN twin of the web Tooltip.
import { useEffect, useRef, useState } from 'react'
import { type GestureResponderEvent, Pressable, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { fromLeft, isRtl, mono, ui, useMergedRef, useT, rad, sized } from './base'
import { usePlaced } from './overlay'
import { boxStyle, handleProps, type StyleProps } from '../system'

const HOLD_MS = 500 // a long press, as Pressable times it
const LINGER_MS = 1500 // the bubble outlives the finger that covered it
const SLOP = 10 // px a finger may drift and still be holding
// The touch list holds the point on every platform; a browser's touch event has none of its own.
const finger = ({ nativeEvent: { changedTouches } }: GestureResponderEvent) => ({
  x: changedTouches[0]?.pageX ?? 0,
  y: changedTouches[0]?.pageY ?? 0,
})

/** Tooltip: a hint bubble with an optional shortcut keycap, above its child, or below where there is no room — on hover (web)
 * or long-press (touch). On touch it stays a moment after the finger lifts; a control inside still gets its own press. */
export function Tooltip({
  label,
  shortcut,
  open,
  delay = 300,
  children,
  t: tp,
  ...box
}: {
  label: string
  shortcut?: string
  /** Shows it (a preview, a tour) or keeps it hidden; leave out for hover and long press. */
  open?: boolean
  /** Hover delay in ms before the bubble shows. Default 300. */
  delay?: number
  children: React.ReactNode
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const [own, setShow] = useState(false)
  const show = open ?? own
  const { anchor, at, spot, size, maxWidth, onLayout } = usePlaced(show, { side: 'top', align: 'center' })
  // The bubble stands at the start of a view as wide as it may get: a view no wider than the trigger would squeeze it.
  const left = (spot?.x ?? 0) - (isRtl() ? maxWidth - (size?.width ?? 0) : 0)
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
      onHoverIn={() => (delay > 0 ? after(delay, true) : setShow(true))}
      onHoverOut={() => {
        stop()
        setShow(false)
      }}
      onTouchStart={(e) => {
        start.current = finger(e)
        after(HOLD_MS, true)
      }}
      onTouchMove={(e) => {
        const { x, y } = finger(e)
        if (Math.hypot(x - start.current.x, y - start.current.y) <= SLOP) return
        // A scroll: nothing comes up, and what is up goes.
        stop()
        setShow(false)
      }}
      onTouchEnd={lift}
      onTouchCancel={lift}
      {...handleProps(box)}
      ref={useMergedRef(anchor, box.ref)}
      style={[{ alignSelf: 'flex-start' }, boxStyle(box)]}
    >
      {at && spot ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            ...fromLeft(left - at.x),
            top: spot.y - at.y,
            width: maxWidth,
            alignItems: 'flex-start',
            zIndex: 20,
            opacity: size ? 1 : 0,
          }}
        >
          <View
            onLayout={onLayout}
            style={sized(t, {
              minHeight: 30,
              maxWidth: '100%',
              paddingHorizontal: 10,
              borderRadius: rad(t, 10),
              backgroundColor: t.s3,
              borderWidth: 1,
              borderColor: t.outline,
              flexDirection: 'row',
              alignItems: 'center',
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 8 },
              shadowOpacity: 0.2,
              shadowRadius: 10,
              elevation: 6,
            })}
          >
            <Text style={sized(t, { flexShrink: 1, ...ui(600), fontSize: 12.5, color: t.on })}>{label}</Text>
            {shortcut ? (
              <Text style={sized(t, { ...mono(600), fontSize: 11, color: t.onVar, marginStart: 8 })}>{shortcut}</Text>
            ) : null}
          </View>
        </View>
      ) : null}
      {children}
    </Pressable>
  )
}
