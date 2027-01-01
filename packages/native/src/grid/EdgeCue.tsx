import Animated from 'react-native-reanimated'
import { type Theme, withAlpha } from '@unspoken/vessel-ui-core'
import { swapsSides } from '../controls/base'
import { Gradient } from '../components/Gradient'
import type { Pager } from './usePager'

/**
 * The cross-page cue: while a dragged tile is held at a screen edge, a --vsl-primary glow fills in from that edge
 * over EDGE_DWELL_MS, then the page flips. Place it absolutely over the area that holds your `GridView`.
 */
export function EdgeCue({ t, pager }: { t: Theme; pager: Pager }) {
  const side = pager.edgeSide
  if (side === 0) return null
  const land = pager.landscape
  const glow = withAlpha(t.primary, 1) // any colour a theme takes, as one that a phone reads too
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: 'absolute', zIndex: 10 },
        land
          ? { left: 0, right: 0, height: 100, ...(side < 0 ? { top: 0 } : { bottom: 0 }) }
          : { top: 0, bottom: 0, width: 60, ...(side < 0 !== swapsSides() ? { left: 0 } : { right: 0 }) },
        pager.edgeFillStyle,
      ]}
    >
      <Gradient
        to={land ? (side < 0 ? 'down' : 'up') : side < 0 ? 'right' : 'left'}
        colors={[glow, glow]}
        fade={[128 / 255, 0]}
      />
    </Animated.View>
  )
}
