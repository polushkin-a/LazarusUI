// A group that scrolls under a finger (`GroupNode.drag`): a list inside a tile, which a plain ScrollView would lose to
// the grid's page swipe (this gesture claims the finger first, 6 px against the pager's 12). The PC wheel scrolls it
// too; the edge it can still scroll towards fades into the tile's surface, so a cut row peeks.
import { LinearGradient } from 'expo-linear-gradient'
import { type ReactNode, useContext, useState } from 'react'
import { Animated, View, type ViewStyle } from 'react-native'
import { GestureDetector } from 'react-native-gesture-handler'
import { withAlpha } from '@lazarus-ui/core'
import { TileStateContext } from '@lazarus-ui/native'
import type { GroupNode } from '../engine'
import { useDragScroll, useWheel } from './motion'

export function DragScroll({
  drag,
  style,
  contentStyle,
  paint,
  children,
}: {
  drag: NonNullable<GroupNode['drag']>
  style: ViewStyle
  contentStyle?: ViewStyle
  paint: (p: string) => string
  children: ReactNode
}) {
  const across = drag.axis === 'x'
  const [vp, setVp] = useState(0)
  const [content, setContent] = useState(0)
  const scroll = useDragScroll(across, Math.max(0, content + (drag.end ?? 0) - vp), drag.reset ?? null)
  const wheelRef = useWheel(scroll.wheel, 0)
  const surface = paint(useContext(TileStateContext).hover ? 'var(--s2)' : 'var(--s1)')
  const [fs, fe] = drag.fade ?? [0, 0]
  return (
    <GestureDetector gesture={scroll.gesture}>
      <View
        ref={wheelRef}
        onLayout={(e) => setVp(across ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
        style={[{ flex: 1, minHeight: 0, overflow: 'hidden' }, style]}
      >
        <Animated.View
          onLayout={(e) => setContent(across ? e.nativeEvent.layout.width : e.nativeEvent.layout.height)}
          style={[
            // Along x the row takes its content's width (not the viewport's): that's how far it scrolls.
            across ? { flexDirection: 'row', alignSelf: 'flex-start' } : null,
            contentStyle,
            { transform: [across ? { translateX: scroll.off } : { translateY: scroll.off }] },
          ]}
        >
          {children}
        </Animated.View>
        {fs && scroll.fade.start ? <Fade surface={surface} edge="start" across={across} size={fs} /> : null}
        {fe && scroll.fade.end ? <Fade surface={surface} edge="end" across={across} size={fe} /> : null}
      </View>
    </GestureDetector>
  )
}

/** The fade on a scroll edge: the tile's surface melting into the rows (any colour a theme takes: hex, rgb(), oklch()). */
export function Fade({
  surface,
  edge,
  across,
  size,
}: {
  surface: string
  edge: 'start' | 'end'
  across: boolean
  size: number
}) {
  const clear = withAlpha(surface, 0)
  const colors: [string, string] = edge === 'start' ? [surface, clear] : [clear, surface]
  return (
    <LinearGradient
      pointerEvents="none"
      colors={colors}
      start={{ x: 0, y: 0 }}
      end={across ? { x: 1, y: 0 } : { x: 0, y: 1 }}
      style={{
        position: 'absolute',
        ...(across
          ? { top: 0, bottom: 0, width: size, ...(edge === 'start' ? { left: 0 } : { right: 0 }) }
          : { left: 0, right: 0, height: size, ...(edge === 'start' ? { top: 0 } : { bottom: 0 }) }),
      }}
    />
  )
}
