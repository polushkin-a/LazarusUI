// RN twin of the web's Loader. The DOM's CSS keyframes become Animated loops.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { ComponentProps } from 'react'
import { Animated, Easing, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import type { Theme } from '@unspoken/vessel-ui-core'
import { LOADER_SHAPES, morphPath } from '@unspoken/vessel-ui-core/internal'
import { useT, rad, px, sized } from './base'
import { useLoop } from './motion'
import { boxStyle, handleProps, type StyleProps } from '../system'

// Loader shapes (core `morphPath`): same commands each, so Animated blends their numbers into a morph.
const SHAPES = LOADER_SHAPES.map((s) => morphPath(s))
const LOOP = [...SHAPES, ...SHAPES.slice(0, 1)] // back to the first
// In the browser Animated's own `collapsable` would end up on the <path>, where React has no use for it.
const AnimatedPath = Animated.createAnimatedComponent(
  ({ collapsable, ...props }: ComponentProps<typeof Path> & { collapsable?: boolean }) => <Path {...props} />,
)
// the web's cubic-bezier(.65, 0, .35, 1) on each third of the loop
const EASE = Easing.bezier(0.65, 0, 0.35, 1)
const SPIN = {
  native: true,
  easing: (x: number) => (Math.min(2, Math.floor(x * 3)) + EASE(x * 3 - Math.min(2, Math.floor(x * 3)))) / 3,
}

/** Loader — a shape that spins and morphs circle → diamond → star → circle; `container` sits it on a --vsl-pc tile. */
export function Loader({
  container,
  size = container ? 26 : 20,
  color,
  'aria-label': name,
  t: tp,
  ...box
}: {
  /** Shape size. Default 20, or 26 on the tile. */
  size?: number
  container?: boolean
  /** Default `t.primary`. */
  color?: string
  /** Names it for screen readers. Default: `labels.loader.name` of the VesselProvider. */
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const labels = useLabels('loader')
  const t = useT(tp)
  // reduced motion: a still circle
  const v = useLoop(2400)
  // The turning goes on while the app is busy; the outline can't, it is no transform.
  const turn = useLoop(2400, true, false, 0, SPIN)
  // one third of the loop per morph, eased like the web's spline keyTimes
  const thirds = { inputRange: [0, 1 / 3, 2 / 3, 1], easing: EASE }
  const d = v.interpolate({ ...thirds, outputRange: LOOP })
  const rotate = turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '450deg'] })
  const shape = (s: number) => (
    <Animated.View style={{ width: s, height: s, transform: [{ rotate }] }}>
      <Svg width={s} height={s} viewBox="0 0 100 100">
        <AnimatedPath d={d} fill={color ?? t.primary} />
      </Svg>
    </Animated.View>
  )
  if (container) {
    return (
      <View
        accessibilityRole="progressbar"
        accessibilityLabel={name ?? labels.name}
        aria-busy
        {...handleProps(box)}
        style={[
          sized(t, {
            width: 44,
            height: 44,
            borderRadius: rad(t, 14),
            backgroundColor: t.pc,
            alignItems: 'center',
            justifyContent: 'center',
          }),
          boxStyle(box),
        ]}
      >
        {shape(px(t, size))}
      </View>
    )
  }
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={name ?? labels.name}
      aria-busy
      {...handleProps(box)}
      style={boxStyle(box)}
    >
      {shape(px(t, size))}
    </View>
  )
}
