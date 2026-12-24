// RN twin of web/components/link — Link.
import {
  type GestureResponderEvent,
  type StyleProp,
  Text,
  type TextInstance,
  type TextStyle,
  type ViewStyle,
} from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon } from '../icons/Icon'
import { ui, useT } from './base'
import { linkProps } from './linking'
import { boxStyle, type HandleProps, handleProps, type LayoutProps } from '../system'

/** Link: an underlined text link. Inside a `<Text>` it takes that text's font; on its own, give it a `size`. */
export function Link({
  href,
  children,
  tone = 'primary',
  underline = 'always',
  external,
  externalLabel = '(opens in the browser)',
  size,
  onClick,
  style,
  t: tp,
  ...box
}: {
  /** Opened by the system on a phone (`https:`, `mailto:`, `tel:` or your app's own scheme), a plain link in the
   * browser. */
  href: string
  children: string
  /** primary — the accent colour · inherit — the colour of the text around it. */
  tone?: 'primary' | 'inherit'
  /** `hover` draws no line on a touch screen. */
  underline?: 'always' | 'hover'
  /** Marks a link that leaves the app with an icon; in the browser it opens a new tab. */
  external?: boolean
  /** Read after an `external` link's text (i18n). */
  externalLabel?: string
  /** Font size of a link that stands on its own: also sets the UI font. */
  size?: number
  /** Runs before the link opens; `event.preventDefault()` keeps it closed (to navigate inside the app). */
  onClick?: (e: GestureResponderEvent) => void
  /** Merged over the control's own style and the layout props. */
  style?: StyleProp<TextStyle>
  t?: Theme
} & LayoutProps &
  HandleProps<TextInstance>) {
  const t = useT(tp)
  const ink = tone === 'primary' ? t.primary : undefined
  return (
    <Text
      {...handleProps(box)}
      accessibilityRole="link"
      accessibilityLabel={external ? `${children} ${externalLabel}` : undefined}
      {...linkProps(href, external, onClick)}
      style={[
        size ? { ...ui(500), fontSize: size } : null,
        ink ? { color: ink } : null,
        { textDecorationLine: underline === 'always' ? 'underline' : 'none' },
        boxStyle({ ...box, style: style as StyleProp<ViewStyle> }),
      ]}
    >
      {children}
      {/* an inline view stands on the baseline: down a little, to the middle of the letters */}
      {external ? (
        <Icon
          name="open_in_new"
          size={size ?? 13}
          color={ink ?? t.on}
          style={{ marginStart: 3, transform: [{ translateY: 2 }] }}
        />
      ) : null}
    </Text>
  )
}
