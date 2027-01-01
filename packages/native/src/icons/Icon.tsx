import type { ReactElement, ReactNode } from 'react'
import { type StyleProp, View, type ViewStyle } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { getTheme, ICON_PATHS, type IconName, iconPath } from '@unspoken/vessel-ui-core'
import { ICON_FALLBACK } from '@unspoken/vessel-ui-core/internal'
import { useOptionalTheme } from '../theme/VesselProvider'

/**
 * What every `icon` prop takes: a name, a 24×24 SVG path, an element of your own, or a function that draws one in the
 * colour and size the component gives its icon.
 */
export type IconSource =
  IconName | (string & {}) | ReactElement | ((p: { size: number; color: string; filled: boolean }) => ReactNode)

export interface IconProps {
  /** Icon name from the VesselUI set (see `ICON_PATHS`), one added with `registerIcons`, or a 24×24 SVG path; unknown
   * names fall back to a generic glyph. Or your own icon: an element, or a function that draws it. */
  name: IconSource
  size?: number
  /** Default: the text colour of the theme (`on`). */
  color?: string
  /** The filled glyph instead of the outlined one, where the set has it (`<name>_fill`). */
  filled?: boolean
  style?: StyleProp<ViewStyle>
}

/** VesselUI's own icon — draws a 24×24 path from the shared set. One component for react-native-web
 * and native, so a glyph looks identical everywhere and there's no vendor icon-font dependency. */
export function Icon({ name, size = 24, color: own, filled, style }: IconProps) {
  const theme = useOptionalTheme()
  // A phone has no colour to inherit.
  const color = own ?? (theme ?? getTheme('palenight', 'dark')).on
  if (typeof name !== 'string')
    return (
      <View style={[{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }, style]}>
        {typeof name === 'function' ? name({ size, color, filled: !!filled }) : name}
      </View>
    )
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
