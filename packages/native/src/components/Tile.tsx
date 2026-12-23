import type React from 'react'
import { createContext, useContext } from 'react'
import { Animated, Platform, Pressable, type StyleProp, type ViewStyle } from 'react-native'
import styled from 'styled-components/native'
import { parseColor, withAlpha } from '@vessel-ui/core'
import { useLoop, useReducedMotion } from '../controls/motion'
import { RADII, type Theme } from '../theme'

export interface TileProps {
  t: Theme
  children: React.ReactNode
  style?: StyleProp<ViewStyle>
  onPress?: () => void
  /** Background override — e.g. the crit-c alert fill. Defaults to the s1 surface. */
  tint?: string
  /** Draw the pulsing alert ring. Defaults to on for a crit-c tint (a metric over its limit); a button that
   * merely uses the crit-c colour (a destructive action) passes false. */
  alert?: boolean
  /** What a screen reader calls a pressable tile (default: its text). */
  label?: string
}

/** Interaction state a wrapper (e.g. the web canvas) passes down to the tile body without every widget
 * knowing about it. `hover` lifts the surface to --vsl-s2. */
export const TileStateContext = createContext<{
  hover?: boolean
  /** The alert ring of a tile over its limit: pulsing (default), steady, or none (the crit fill stays). */
  ring?: 'pulse' | 'static' | 'none'
}>({})

/** The tile surface colour under the current interaction state — for tiles that paint their own shell. */
export function useTileSurface(t: Theme): string {
  return useContext(TileStateContext).hover ? t.s2 : t.s1
}

// tile: a flat s1 surface, radius 24, no border / sheen / shadow. The alert state is a crit-c `tint`.
// Animated for the alert ring.
const StyledTileView = styled(Animated.View)<{ bg: string }>`
  background-color: ${(props) => props.bg};
  border-radius: ${RADII.widget}px;
  overflow: hidden;
  position: relative;
`

const StyledTilePressable = styled(Animated.createAnimatedComponent(Pressable))<{ bg: string }>`
  background-color: ${(props) => props.bg};
  border-radius: ${RADII.widget}px;
  overflow: hidden;
  position: relative;
`

/**
 * Canon "Alert": a value over its limit sits on --vsl-crit-c AND carries a 2.5px --vsl-crit ring outside the tile that
 * fades between a quarter and full, 1.2 s a round; with "reduce motion" on it is a double ring that holds still. A
 * box-shadow, so the tile's own clipping doesn't cut it off. The web runs the `vslAlert` keyframe, a phone a loop.
 */
function useAlertRing(t: Theme, ring: 'pulse' | 'static' | 'none'): ViewStyle | null {
  const still = useReducedMotion()
  const web = Platform.OS === 'web'
  const loop = useLoop(600, ring === 'pulse' && !web, true)
  if (ring === 'none') return null
  const full = `0 0 0 2.5px ${t.crit}`
  const faint = withAlpha(t.crit, 0.25)
  if (ring === 'static') return { boxShadow: full }
  if (still) return { boxShadow: `${full}, 0 0 0 5px ${faint}` }
  // A colour nobody can read cannot be animated: the ring stays full.
  if (!web && !parseColor(t.crit)) return { boxShadow: full }
  if (web) return { boxShadow: full, animation: 'vslAlert 1.2s ease-in-out infinite' } as ViewStyle
  const color = loop.interpolate({ inputRange: [0, 1], outputRange: [faint, t.crit] })
  return { boxShadow: [{ offsetX: 0, offsetY: 0, spreadDistance: 2.5, color }] } as unknown as ViewStyle
}

export function Tile({ t, style, children, onPress, tint, label, alert: alertOn = tint === t.critC }: TileProps) {
  const { hover, ring = 'pulse' } = useContext(TileStateContext)
  const bg = tint ?? (hover ? t.s2 : t.s1)
  const alert = useAlertRing(t, alertOn ? ring : 'none')

  if (onPress) {
    return (
      <StyledTilePressable
        onPress={onPress}
        // A pressable tile is a button to a screen reader (its name: the tile's text).
        accessibilityRole="button"
        accessibilityLabel={label}
        bg={bg}
        style={[style, alert, Platform.OS === 'web' && ({ cursor: 'pointer' } as unknown as ViewStyle)]}
      >
        {children}
      </StyledTilePressable>
    )
  }

  return (
    <StyledTileView bg={bg} style={[style, alert]}>
      {children}
    </StyledTileView>
  )
}
