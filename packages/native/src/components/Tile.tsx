import type React from 'react'
import { createContext, useContext } from 'react'
import { Platform, type StyleProp, type ViewStyle } from 'react-native'
import styled from 'styled-components/native'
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
const StyledTileView = styled.View<{ bg: string }>`
  background-color: ${(props) => props.bg};
  border-radius: ${RADII.widget}px;
  overflow: hidden;
  position: relative;
`

const StyledTilePressable = styled.Pressable<{ bg: string }>`
  background-color: ${(props) => props.bg};
  border-radius: ${RADII.widget}px;
  overflow: hidden;
  position: relative;
`

export function Tile({ t, style, children, onPress, tint, label, alert: alertOn = tint === t.critC }: TileProps) {
  const { hover, ring = 'pulse' } = useContext(TileStateContext)
  const bg = tint ?? (hover ? t.s2 : t.s1)
  // Canon "Alert": a value over its limit sits on --vsl-crit-c AND carries a 3px --vsl-crit ring outside the tile that
  // pulses (1.4s). A box-shadow, so the tile's own clipping doesn't cut it off; the pulse is the web
  // `vslAlert` keyframe (native shows the steady ring).
  const alert: ViewStyle | null =
    alertOn && ring !== 'none'
      ? ({
          boxShadow: `0 0 0 3px ${t.crit}`,
          ...(Platform.OS === 'web' && ring === 'pulse' ? { animation: 'vslAlert 1.4s ease-in-out infinite' } : null),
        } as ViewStyle)
      : null

  if (onPress) {
    return (
      <StyledTilePressable
        onPress={onPress}
        // A pressable tile is a button to a screen reader (its name: the tile's text).
        accessibilityRole="button"
        accessibilityLabel={label}
        bg={bg}
        style={() => [style, alert, Platform.OS === 'web' && ({ cursor: 'pointer' } as unknown as ViewStyle)]}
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
