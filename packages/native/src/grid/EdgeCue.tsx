import { LinearGradient } from 'expo-linear-gradient'
import Animated from 'react-native-reanimated'
import { type Theme, withAlpha } from '@vessel-ui/core'
import type { Pager } from './usePager'

/**
 * The cross-page cue: while a dragged tile is held at a screen edge, a --vsl-primary glow fills in from that edge
 * over EDGE_DWELL_MS, then the page flips. Place it absolutely over the area that holds your `GridView`.
 */
export function EdgeCue({ t, pager }: { t: Theme; pager: Pager }) {
  const side = pager.edgeSide
  if (side === 0) return null
  const land = pager.landscape
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', zIndex: 10 },
        land
          ? { left: 0, right: 0, height: 100, ...(side < 0 ? { top: 0 } : { bottom: 0 }) }
          : { top: 0, bottom: 0, width: 60, ...(side < 0 ? { left: 0 } : { right: 0 }) },
        pager.edgeFillStyle,
      ]}
    >
      <LinearGradient
        style={{ flex: 1 }}
        colors={[withAlpha(t.primary, 128 / 255), withAlpha(t.primary, 0)]} // any colour a theme takes
        start={land ? { x: 0, y: side < 0 ? 0 : 1 } : { x: side < 0 ? 0 : 1, y: 0 }}
        end={land ? { x: 0, y: side < 0 ? 1 : 0 } : { x: side < 0 ? 1 : 0, y: 0 }}
      />
    </Animated.View>
  )
}
