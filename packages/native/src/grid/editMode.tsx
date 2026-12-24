import type React from 'react'
import { useEffect, useRef } from 'react'
import { View, Animated, Easing, type StyleProp, type ViewProps, type ViewStyle } from 'react-native'
import { GRID, gapFor, RADII, type Theme } from '@vessel-ui/core'
import { rad } from '../controls/base'
import { useReducedMotion } from '../controls/motion'

/**
 * Edit-mode pieces around the grid. Edit mode is a separate state, not an always-editable grid: a stray swipe
 * mustn't drag a tile away. The tile chrome itself (✕, ring, pads, arrows, ghost, Undo) is TileChrome, drawn
 * by DraggableTile.
 */

/** Cell guides under the tiles(a quiet 1.5px --vsl-outline ring at the tile radius) — shows the cells the
 * tiles snap to. */
export function Guides({
  t,
  cell,
  cols = GRID.cols,
  rows = GRID.rows,
  gap = gapFor(cell),
}: {
  t: Theme
  cell: number
  cols?: number
  rows?: number
  gap?: number
}) {
  const step = cell + gap
  const out: React.ReactElement[] = []
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      out.push(
        <View
          key={`${x}-${y}`}
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: x * step,
            top: y * step,
            width: cell,
            height: cell,
            borderWidth: 1.5,
            borderColor: t.outline,
            borderRadius: rad(t, RADII.widget),
          }}
        />,
      )
    }
  }
  return <>{out}</>
}

/**
 * The iOS jiggle (canon "Edit · idle": ±.6°, .32s). Reads as "editable" without a word of explanation.
 *
 * Each tile gets its own duration and a negative delay so the phases scatter — synchronised
 * wobbling looks like one rigid sheet rather than loose tiles. With the system's "reduce motion" on they stay still.
 */
export function Wiggle({
  index,
  enabled: on = true,
  children,
  style,
  ...rest
}: Omit<ViewProps, 'style'> & {
  index: number
  enabled?: boolean
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
}) {
  const enabled = !useReducedMotion() && on
  const spin = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (!enabled) {
      spin.stopAnimation()
      spin.setValue(0)
      return
    } // still in view mode -> no wiggle
    const duration = 320 + (index % 5) * 12
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(spin, { toValue: 1, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
        Animated.timing(spin, { toValue: 0, duration, easing: Easing.inOut(Easing.quad), useNativeDriver: true }),
      ]),
    )
    // Negative-delay equivalent: start each tile at a different point in the cycle.
    spin.setValue((index % 7) / 7)
    loop.start()
    return () => loop.stop()
  }, [index, spin, enabled])

  // Only tilt while editing. At rest spin=0, which maps to -0.6deg — so applying the transform in view
  // mode left EVERY tile permanently tilted. Drop the transform entirely when disabled (upright).
  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['-0.6deg', '0.6deg'] })
  return (
    <Animated.View {...rest} style={[style, enabled ? { transform: [{ rotate }] } : null]}>
      {children}
    </Animated.View>
  )
}

/** Dims what's behind the grid so edit mode reads as a mode, not a glitch. Doesn't take touches. */
export function Scrim() {
  return (
    <View
      pointerEvents="none"
      style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: 'rgba(8,9,15,0.42)' }}
    />
  )
}
