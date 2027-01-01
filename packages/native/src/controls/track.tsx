// The touch plumbing of a horizontal track (Slider, HueSlider, Fader, RangeSlider), the twin of the web's
// useRangeTrack: a tap or a drag sets the value, the nearest one the slider can take, and a finger that drifts off
// keeps its drag. A finger may as well be about to scroll the page: it sets nothing until it moves along the track, or
// is lifted where it came down; one that moves up or down is left to the ScrollView around.
import type { ReactNode } from 'react'
import { useEffect, useRef, useState } from 'react'
import {
  type GestureResponderEvent,
  type GestureResponderHandlers,
  type LayoutChangeEvent,
  Platform,
  StyleSheet,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { clamp, type Ruler } from '@unspoken/vessel-ui-core/internal'
import { useLatest } from '@unspoken/vessel-ui-core/react'
import { isRtl, NO_SELECT, rad, sized } from './base'
import type { Theme } from '@unspoken/vessel-ui-core'

/** How far a finger moves along the track before it is a drag. */
const SLOP = 6

type Touch = { pageX: number; pageY: number }
/** react-native-web: a mouse can't be about to scroll, so its press counts at once. */
const isMouse = (e: GestureResponderEvent) => (e.nativeEvent as { type?: string }).type === 'mousedown'

/**
 * One finger on a track: `onStart` where it takes hold, with the place it came down at, `onMove` as it goes on, `onEnd`
 * when it lets go. Places are along the track from 0 to 1, from the end where reading starts. Any other finger is ignored.
 * `drag` goes on the track, `tap` on a layer that fills it: a drag that starts takes the finger over from the tap, and
 * with that keeps the lists and pagers around from scrolling.
 */
export function useTrackPress(
  on: { onStart: (at: number, down: number) => void; onMove: (at: number) => void; onEnd: () => void },
  inert?: boolean,
) {
  const width = useRef(1)
  const press = useRef<{ id: unknown; x: number; y: number; left: number; held: boolean; moved: boolean } | null>(null)
  const letGo = useLatest(on.onEnd)
  // Switched off under a finger: it holds nothing any more.
  useEffect(() => {
    if (!inert || !press.current) return
    const { held } = press.current
    press.current = null
    if (held) letGo.current()
  }, [inert, letGo])
  const onLayout = (e: LayoutChangeEvent) => {
    width.current = Math.max(1, e.nativeEvent.layout.width)
  }
  if (inert) return { onLayout, drag: {}, tap: undefined }

  const at = (x: number) => {
    const f = clamp((x - (press.current?.left ?? 0)) / width.current, 0, 1)
    // Right to left the low end is on the right, as React Native mirrors the `left` of what is drawn on the track.
    return isRtl() ? 1 - f : f
  }
  /** Where the finger that came down first is in an event; none when the event is another finger's. */
  const mine = ({ nativeEvent: n }: GestureResponderEvent): Touch | undefined => {
    const id = press.current?.id
    return n.touches?.find((t) => t.identifier === id) ?? (n.identifier === id ? n : undefined)
  }
  const down = (e: GestureResponderEvent) => {
    const { identifier, pageX, pageY, locationX } = e.nativeEvent
    press.current = { id: identifier, x: pageX, y: pageY, left: pageX - locationX, held: false, moved: false }
  }
  const end = () => {
    const held = press.current?.held
    press.current = null
    if (held) on.onEnd()
  }
  const drag: GestureResponderHandlers = {
    onStartShouldSetResponder: isMouse,
    onMoveShouldSetResponder: (e) => {
      const p = press.current
      const to = p && mine(e)
      if (!to) return false
      const [x, y] = [Math.abs(to.pageX - p.x), Math.abs(to.pageY - p.y)]
      return x > SLOP && x > y
    },
    onResponderGrant: (e) => {
      if (!press.current) down(e)
      const p = press.current
      if (!p) return
      p.held = true
      on.onStart(at(mine(e)?.pageX ?? p.x), at(p.x))
      return true // Android: the native scroll views around leave the finger alone from here
    },
    onResponderMove: (e) => {
      const to = mine(e)
      if (to) on.onMove(at(to.pageX))
    },
    onResponderTerminationRequest: () => false,
    onResponderRelease: end,
    onResponderTerminate: end,
  }
  const tap: GestureResponderHandlers = {
    onStartShouldSetResponder: (e) => !isMouse(e),
    onResponderGrant: down,
    onResponderMove: (e) => {
      const p = press.current
      const to = p && mine(e)
      if (to && Math.hypot(to.pageX - p.x, to.pageY - p.y) > SLOP) p.moved = true
    },
    onResponderRelease: () => {
      const p = press.current
      if (p && !p.held && !p.moved) {
        on.onStart(at(p.x), at(p.x))
        on.onEnd()
      }
      press.current = null
    },
    // Terminated by a drag of the track, which goes on with the same `press`, or by a scroll.
  }
  return { onLayout, drag, tap }
}

/** `useTrackPress` for one value: what a drag asks for, whether one is on, and `nudge` for a screen reader's swipe. */
export function useSlide({
  value,
  ruler,
  onChange,
  onChangeEnd,
  inert,
}: {
  value: number
  ruler: Ruler
  onChange: (v: number) => void
  /** The value a drag, a tap or a swipe ended on. */
  onChangeEnd?: (v: number) => void
  inert?: boolean
}) {
  const [dragging, setDragging] = useState(false)
  // What a drag has asked for so far: it may end before the last change is drawn.
  const asked = useRef(value)
  const from = useRef(value)
  const now = useLatest(value)
  const to = (at: number) => {
    const next = ruler.snap(ruler.valueAt(at))
    if (next === asked.current) return
    asked.current = next
    onChange(next)
  }
  const press = useTrackPress(
    {
      onStart: (at) => {
        setDragging(true)
        from.current = asked.current = now.current
        to(at)
      },
      onMove: to,
      onEnd: () => {
        setDragging(false)
        // The limits may have moved since the last move.
        if (asked.current !== from.current) onChangeEnd?.(ruler.within(asked.current))
      },
    },
    inert,
  )
  const nudge = inert
    ? undefined
    : (v: number) => {
        onChange(v)
        onChangeEnd?.(v)
      }
  return { dragging, press, nudge }
}

// In a browser the finger that moves up or down is the page's.
const PAN = (Platform.OS === 'web' ? { touchAction: 'pan-y' } : null) as ViewStyle | null

/** The view a `useTrackPress` listens on. What is drawn on it must be `pointerEvents="none"`. */
export function Track({
  press: { onLayout, drag, tap },
  style,
  children,
  ...rest
}: { press: ReturnType<typeof useTrackPress>; style: ViewStyle; children: ReactNode } & Omit<ViewProps, 'style'>) {
  return (
    <View {...rest} onLayout={onLayout} {...drag} style={[NO_SELECT, PAN, style]}>
      {tap ? <View {...tap} style={StyleSheet.absoluteFill} /> : null}
      {children}
    </View>
  )
}

/** Two halves of a track that each stop `gap` px short of the handle at `pct` (fill first, rest after). */
export function Halves({
  t,
  pct,
  gap,
  h,
  top,
  outer,
  inner,
  fill,
  rest,
}: {
  t: Theme
  pct: number
  gap: number
  h?: number
  top: number
  /** Corners at the ends of the track, and at the handle. */
  outer: number
  inner: number
  fill: string
  rest: string
}) {
  const box = { position: 'absolute' as const, top, height: h, bottom: h == null ? 0 : undefined }
  const [o, i] = [rad(t, outer), rad(t, inner)]
  const corners = (start: number, end: number) => ({
    borderTopLeftRadius: start,
    borderBottomLeftRadius: start,
    borderTopRightRadius: end,
    borderBottomRightRadius: end,
  })
  return (
    <>
      <View pointerEvents="none" style={sized(t, { ...box, left: 0, width: `${pct}%`, paddingRight: gap })}>
        <View style={sized(t, { flex: 1, ...corners(o, i), backgroundColor: fill })} />
      </View>
      <View pointerEvents="none" style={sized(t, { ...box, right: 0, left: `${pct}%`, paddingLeft: gap })}>
        <View style={sized(t, { flex: 1, ...corners(i, o), backgroundColor: rest })} />
      </View>
    </>
  )
}

/** The fill of a slider with an origin: from there to the handle, over two halves that are both the rest. `gap`: what is
 * left free before the handle. */
export function OriginFill({
  t,
  fill: { from, to },
  below,
  gap,
  h,
  top,
  near,
  color,
}: {
  t: Theme
  fill: { from: number; to: number }
  /** The value is under the origin: the handle is at the start of the fill. */
  below: boolean
  gap: number
  h: number
  top: number
  /** Corners at the handle. */
  near: number
  color: string
}) {
  const [start, end] = below ? [rad(t, near), rad(t, 2)] : [rad(t, 2), rad(t, near)]
  return (
    <View
      pointerEvents="none"
      style={sized(t, {
        position: 'absolute',
        top,
        height: h,
        left: `${from}%`,
        right: `${100 - to}%`,
        ...(below ? { paddingLeft: gap } : { paddingRight: gap }),
      })}
    >
      <View
        style={sized(t, {
          flex: 1,
          backgroundColor: color,
          borderTopLeftRadius: start,
          borderBottomLeftRadius: start,
          borderTopRightRadius: end,
          borderBottomRightRadius: end,
        })}
      />
    </View>
  )
}
