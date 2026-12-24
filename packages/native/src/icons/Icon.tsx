import type { StyleProp, ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { ICON_FALLBACK, ICON_PATHS, iconPath } from '@vessel-ui/core'

export interface IconProps {
  /** Icon name from the VesselUI set (see `ICON_PATHS`), one added with `registerIcons`, or a 24×24 SVG path; unknown
   * names fall back to a generic glyph. */
  name: string
  size?: number
  color?: string
  /** The filled glyph instead of the outlined one, where the set has it (`<name>_fill`). */
  filled?: boolean
  style?: StyleProp<ViewStyle>
}

/** VesselUI's own icon — draws a 24×24 path from the shared set. One component for react-native-web
 * and native, so a glyph looks identical everywhere and there's no vendor icon-font dependency. */
export function Icon({ name, size = 24, color = 'currentColor', filled, style }: IconProps) {
  // React Native bundles don't tree-shake, so the whole set is always here; registered icons come first.
  const d = iconPath(name, filled, ICON_PATHS) ?? ICON_PATHS[ICON_FALLBACK]
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      {/* The paths are authored for the default nonzero fill-rule (holes come from opposite winding), so don't
          force even-odd here. */}
      <Path d={d} fill={color} />
    </Svg>
  )
}
