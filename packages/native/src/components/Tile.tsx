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
   * merely uses the crit-c colour (Leave, a liked heart) passes false. */
  alert?: boolean
  /** What a screen reader calls a pressable tile (default: its text). */
  label?: string
}

/** Interaction state a wrapper (the PC canvas, the gallery) passes down to the tile body without every widget
 * knowing about it. `hover` lifts the surface to --s2 (canon "Hover · PC"). */
export const TileStateContext = createContext<{
  hover?: boolean
  /** The alert ring of a tile over its limit: pulsing (default), steady, or none (the crit fill stays). */
  ring?: 'pulse' | 'static' | 'none'
  /** The grid is in Edit Mode: a blocked tile shows its two fixes. */
  editing?: boolean
  /** A blocked tile's fix: grow it to `tile` (w×h) or set the grid's cell to `cell`. */
  onFix?: (fix: { tile?: [number, number]; cell?: number }) => void
  /** The tile reports whether it is blocked now — the grid keeps a blocked tile's content live in edit mode. */
  onBlocked?: (blocked: boolean) => void
  /** The tile's own scale (Adaptive size off): replaces the engine's s. */
  scale?: number
  /** The app's Scrolling text (default on): a text too long for its box scrolls; off — it ends in an ellipsis. */
  marquee?: boolean
}>({})

/** The tile's fixed scale (Adaptive size off), for `frameTile`; undefined = adaptive. */
export const useTileScale = () => useContext(TileStateContext).scale

/** The tile surface colour under the current interaction state — for tiles that paint their own shell. */
export function useTileSurface(t: Theme): string {
  return useContext(TileStateContext).hover ? t.s2 : t.s1
}

// v2 tile: a flat s1 surface, radius 24, no border / sheen / shadow. The alert state is a crit-c `tint`.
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
  // Canon "Alert": a value over its limit sits on --crit-c AND carries a 3px --crit ring outside the tile that
  // pulses (1.4s). A box-shadow, so the tile's own clipping doesn't cut it off; the pulse is the web
  // `lzAlert` keyframe (native shows the steady ring).
  const alert: ViewStyle | null =
    alertOn && ring !== 'none'
      ? ({
          boxShadow: `0 0 0 3px ${t.crit}`,
          ...(Platform.OS === 'web' && ring === 'pulse' ? { animation: 'lzAlert 1.4s ease-in-out infinite' } : null),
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
