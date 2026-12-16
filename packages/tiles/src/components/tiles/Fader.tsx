import { useRef, useState } from 'react'
import { View } from 'react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { sliderA11y, type Theme } from '@lazarus-ui/native'
import { MAX_VOL, volColorFor } from './voiceGridParts'

/**
 * A draggable volume fader — vertical or horizontal — usable inline in a tile (mic volume, the per-user
 * mixer). Canon isFader look: a rounded --track groove inset from the hit area, the fill growing from the
 * start, and a short detent line at 100% (Discord's default) overhanging the groove. No thumb — the fill edge
 * is the value. The whole block is the hit area: a gesture-handler Pan that activates on touch-down, so it
 * claims the finger before the page swipe (or the tile's tap / hold) can — dragging a fader never turns the
 * page — and keeps tracking a finger drifting off. The touch's position in the block maps to a value, snapped to
 * `step` (default 5%).
 *
 * Controlled + optimistic: shows the live drag immediately, calls `onChange` every move (the caller debounces
 * the network send and the plugin echoes the confirmed value back into `value`), and clears the local drag on
 * release so the authoritative value takes over.
 */
export function Fader({
  t,
  value,
  orientation,
  onChange,
  max = MAX_VOL,
  color,
  disabled,
  inset = 7,
  detentInset = 2,
  radius = 15,
  step = 5,
  label,
}: {
  t: Theme
  value: number
  orientation: 'v' | 'h'
  onChange: (v: number) => void
  max?: number
  /** Override the fill colour (default: the semantic volume colour). */
  color?: string
  disabled?: boolean
  /** How far the groove sits in from the hit area's sides (cross axis). */
  inset?: number
  /** How far the 100% detent sits in from the hit area's sides — less than `inset`, so it overhangs. */
  detentInset?: number
  radius?: number
  /** The notch the drag snaps to, in % (the tile's "Volume step" setting; default 5). */
  step?: number
  /** What a screen reader calls it (it swipes it a notch at a time). */
  label?: string
}) {
  const size = useRef(0) // length along the axis
  const [drag, setDrag] = useState<number | null>(null)
  const horizontal = orientation === 'h'

  const at = (e: { x: number; y: number }) => {
    if (size.current <= 0) return
    // horizontal: left→0, right→max. vertical: bottom→0, top→max (y grows downward, so invert).
    const frac = horizontal ? e.x / size.current : 1 - e.y / size.current
    const s = Math.max(1, step)
    const v = Math.max(0, Math.min(max, Math.round((frac * max) / s) * s))
    setDrag(v)
    onChange(v)
  }
  const pan = Gesture.Pan()
    .enabled(!disabled)
    .minDistance(0)
    .shouldCancelWhenOutside(false)
    .runOnJS(true)
    .onBegin(at)
    .onUpdate(at)
    .onFinalize(() => setDrag(null))

  const shown = drag ?? value
  const a11y = sliderA11y(label, 0, max, Math.max(1, step), shown, `${shown}%`, disabled ? undefined : onChange)
  const fg = color ?? volColorFor(t, shown)
  const pct = `${(shown / max) * 100}%` as const
  const detent = `${(100 / max) * 100}%` as const

  return (
    <GestureDetector gesture={pan}>
      <View
        {...a11y}
        style={{ flex: 1 }}
        onLayout={(e) => {
          size.current = horizontal ? e.nativeEvent.layout.width : e.nativeEvent.layout.height
        }}
      >
        {/* groove */}
        <View
          style={[
            { position: 'absolute', borderRadius: radius, backgroundColor: t.track },
            horizontal
              ? { left: 0, right: 0, top: inset, bottom: inset }
              : { top: 0, bottom: 0, left: inset, right: inset },
          ]}
        />
        {/* fill: from the left (horizontal) / from the bottom (vertical) */}
        <View
          style={[
            { position: 'absolute', borderRadius: radius, backgroundColor: fg },
            horizontal
              ? { left: 0, top: inset, bottom: inset, width: pct }
              : { bottom: 0, left: inset, right: inset, height: pct },
          ]}
        />
        {/* 100% detent, overhanging the groove — only on a boost scale (a 0–100 fader's 100% is its end) */}
        {max > 100 ? (
          <View
            style={[
              { position: 'absolute', borderRadius: 1, backgroundColor: t.on, opacity: 0.5 },
              horizontal
                ? { left: detent, top: detentInset, bottom: detentInset, width: 2, marginLeft: -1 }
                : { bottom: detent, left: detentInset, right: detentInset, height: 2, marginBottom: -1 },
            ]}
          />
        ) : null}
      </View>
    </GestureDetector>
  )
}
