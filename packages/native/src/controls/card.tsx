// RN twin of web/components/card — Card.
import { Animated, type GestureResponderEvent, Pressable, StyleSheet, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, isText, ui, usePressScale, useT, rad, px, sized } from './base'
import { linkProps } from './linking'
import { boxStyle, handleProps, type StyleProps } from '../system'

// From a style sheet: react-native-web writes a plain style object inline, where `box-none` is no CSS value.
const touch = StyleSheet.create({ none: { pointerEvents: 'none' }, boxNone: { pointerEvents: 'box-none' } })

export type CardVariant = 'filled' | 'outlined' | 'elevated'

/**
 * Card: a surface with optional media, a heading row (icon, title, sub, a trailing control), a body and a footer. With
 * `onClick` or `href` a pressable lies under the content and fills the card, so the card is one press target, while
 * the controls in `right` and `footer` still take their own presses.
 */
export function Card({
  variant = 'filled',
  title,
  sub,
  icon,
  leading,
  right,
  media,
  footer,
  children,
  onClick,
  href,
  disabled,
  'aria-label': label,
  t: tp,
  ...box
}: {
  /** filled — on `t.s2` · outlined — a hairline · elevated — a shadow. */
  variant?: CardVariant
  title?: string
  sub?: string
  /** Icon in the leading chip. */
  icon?: IconSource
  /** Any leading node (an avatar) — wins over `icon`. */
  leading?: React.ReactNode
  /** Any trailing node in the heading row (a menu button, a badge). Stays pressable on a pressable card. */
  right?: React.ReactNode
  /** A picture or any node at the top, edge to edge. */
  media?: React.ReactNode
  /** The bottom row, for buttons. Stays pressable on a pressable card. */
  footer?: React.ReactNode
  /** The body: text, or your own views. On a pressable card it takes no presses: put controls in `right` or
   * `footer`. */
  children?: React.ReactNode
  /** Makes the whole card one button named by its title (or by `aria-label` without one). */
  onClick?: (e: GestureResponderEvent) => void
  /** Makes the whole card one link. */
  href?: string
  disabled?: boolean
  'aria-label'?: string
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const pressable = !!(onClick || href !== undefined)
  const { state, handlers, transform: scaled } = usePressScale(0.98, disabled)
  const lit = pressable && (state.hovered || state.pressed)
  const bg = {
    filled: lit ? t.s3 : t.s2,
    outlined: lit ? t.s2 : 'transparent',
    elevated: lit ? t.s2 : t.s1,
  }[variant]
  const { transform, borderRadius = px(t, rad(t, 22)), padding = px(t, 16), ...own } = boxStyle(box)
  const corner = typeof borderRadius === 'number' ? Math.max(0, borderRadius - 1) : borderRadius
  // Presses on the content fall through to the pressable under it.
  const through = pressable ? touch.none : null
  const head = !!(leading || icon || title || sub || right)
  const body = children != null && children !== false
  const last = !head && !body && !footer
  return (
    <Animated.View
      {...handleProps(box)}
      accessibilityLabel={pressable ? undefined : label}
      style={[
        {
          alignSelf: 'stretch',
          gap: px(t, 12),
          padding,
          borderRadius,
          borderWidth: 1,
          borderColor: variant === 'outlined' ? t.outline : 'transparent',
          backgroundColor: bg,
          opacity: disabled ? 0.45 : 1,
        },
        variant === 'elevated' && {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 10 },
          shadowOpacity: 0.18,
          shadowRadius: 14,
          elevation: 6,
        },
        own,
        { transform: scaled(transform) },
      ]}
    >
      {pressable ? (
        <Pressable
          {...a11yProps({ role: href === undefined ? 'button' : 'link', label: label ?? title }, disabled)}
          disabled={disabled}
          {...handlers}
          {...(href === undefined || disabled ? { onPress: onClick } : linkProps(href, false, onClick))}
          style={[StyleSheet.absoluteFill, { borderRadius: corner }]}
        />
      ) : null}
      {media ? (
        <View
          style={[
            {
              margin: typeof padding === 'number' ? -padding : 0,
              marginBottom: last && typeof padding === 'number' ? -padding : 0,
              borderTopLeftRadius: corner,
              borderTopRightRadius: corner,
              borderBottomLeftRadius: last ? corner : 0,
              borderBottomRightRadius: last ? corner : 0,
              overflow: 'hidden',
            },
            through,
          ]}
        >
          {media}
        </View>
      ) : null}
      {head ? (
        <View style={[sized(t, { flexDirection: 'row', alignItems: 'center', gap: 12 }), touch.boxNone]}>
          {leading || icon ? (
            <View style={through}>
              {leading ?? (
                <View
                  style={sized(t, {
                    width: 36,
                    height: 36,
                    borderRadius: rad(t, 12),
                    backgroundColor: t.pc,
                    alignItems: 'center',
                    justifyContent: 'center',
                  })}
                >
                  <Icon name={icon as string} filled size={px(t, 20)} color={t.onPc} />
                </View>
              )}
            </View>
          ) : null}
          <View style={[{ flex: 1, minWidth: 0 }, through]}>
            {title ? (
              // The pressable already says the title.
              <Text
                aria-hidden={pressable && !label}
                style={sized(t, { ...ui(700), fontSize: 16, lineHeight: 21, letterSpacing: -0.16, color: t.on })}
              >
                {title}
              </Text>
            ) : null}
            {sub ? (
              <Text style={sized(t, { ...ui(400), fontSize: 12.5, lineHeight: 18, color: t.onVar })}>{sub}</Text>
            ) : null}
          </View>
          {right ? <View style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 8 })}>{right}</View> : null}
        </View>
      ) : null}
      {body ? (
        <View style={through}>
          {isText(children) ? (
            <Text style={sized(t, { ...ui(400), fontSize: 14, lineHeight: 20, color: t.onVar })}>{children}</Text>
          ) : (
            children
          )}
        </View>
      ) : null}
      {footer ? (
        <View
          style={[sized(t, { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8 }), touch.boxNone]}
        >
          {footer}
        </View>
      ) : null}
    </Animated.View>
  )
}
