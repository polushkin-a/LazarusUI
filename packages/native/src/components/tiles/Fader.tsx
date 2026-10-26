import { useRef, useState } from 'react'
import { View, type ViewInstance } from 'react-native'
import type { Theme } from '../../theme'
import { MAX_VOL, volColorFor } from './voiceGridParts'

/**
 * A draggable volume fader — vertical or horizontal — usable inline in a tile (mic volume, the per-user
 * mixer). Canon isFader look: a rounded --track groove inset from the hit area, the fill growing from the
 * start, and a short detent line at 100% (Discord's default) overhanging the groove. No thumb — the fill edge
 * is the value. The whole block is the hit area, captured as a responder so a finger drifting off keeps
 * tracking; the touch's absolute pageX/pageY maps to a value (measured with `measureInWindow`). Snaps to 5%.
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
}) {
  const ref = useRef<ViewInstance>(null)
  const geom = useRef({ pos: 0, size: 0 }) // absolute origin + length along the axis
  const [drag, setDrag] = useState<number | null>(null)
  const horizontal = orientation === 'h'

  const measure = () =>
    ref.current?.measureInWindow((x, y, w, h) => {
      geom.current = horizontal ? { pos: x, size: w } : { pos: y, size: h }
    })
  const fromPage = (page: number) => {
    const { pos, size } = geom.current
    if (size <= 0) return
    // horizontal: left→0, right→max. vertical: bottom→0, top→max (screen y grows downward, so invert).
    const frac = horizontal ? (page - pos) / size : 1 - (page - pos) / size
    const v = Math.max(0, Math.min(max, Math.round((frac * max) / 5) * 5))
    setDrag(v)
    onChange(v)
  }

  const shown = drag ?? value
  const fg = color ?? volColorFor(t, shown)
  const pct = `${(shown / max) * 100}%` as const
  const detent = `${(100 / max) * 100}%` as const

  return (
    <View
      ref={ref}
      pointerEvents={disabled ? 'none' : 'box-only'}
      style={{ flex: 1 }}
      onLayout={measure}
      onStartShouldSetResponder={() => !disabled}
      onMoveShouldSetResponder={() => !disabled}
      onResponderTerminationRequest={() => false}
      onResponderGrant={(e) => {
        measure()
        fromPage(horizontal ? e.nativeEvent.pageX : e.nativeEvent.pageY)
      }}
      onResponderMove={(e) => fromPage(horizontal ? e.nativeEvent.pageX : e.nativeEvent.pageY)}
      onResponderRelease={() => setDrag(null)}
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
      {/* 100% detent, overhanging the groove */}
      <View
        style={[
          { position: 'absolute', borderRadius: 1, backgroundColor: t.on, opacity: 0.5 },
          horizontal
            ? { left: detent, top: detentInset, bottom: detentInset, width: 2, marginLeft: -1 }
            : { bottom: detent, left: detentInset, right: detentInset, height: 2, marginBottom: -1 },
        ]}
      />
    </View>
  )
}
