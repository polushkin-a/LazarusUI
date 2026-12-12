import type { StyleProp, ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { ICON_FALLBACK, ICON_PATHS, normalizeIconName, iconPath } from '@lazarus-ui/core'

export interface IconProps {
  /** Icon name from the Lazarus UI set (see `ICON_PATHS`) or one added with `registerIcons`; unknown names fall back
   * to a generic glyph. */
  name: string
  size?: number
  color?: string
  style?: StyleProp<ViewStyle>
}

/** Lazarus UI's own icon — draws a 24×24 path from the shared set. One component for the PC (react-native-web)
 * and the phone, so a glyph looks identical everywhere and there's no vendor icon-font dependency. */
export function Icon({ name, size = 24, color = 'currentColor', style }: IconProps) {
  // Accept mobile-style hyphen names (arrow-back) as well as underscore names (arrow_back).
  // React Native bundles don't tree-shake, so the whole set is always here; registered icons come first.
  const key = normalizeIconName(name)
  const d = iconPath(key) ?? ICON_PATHS[key] ?? ICON_PATHS[ICON_FALLBACK]
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" style={style}>
      {/* MDI / simple-icons paths are authored for the default nonzero fill-rule (holes come from opposite
          winding), so don't force even-odd here. */}
      <Path d={d} fill={color} />
    </Svg>
  )
}
