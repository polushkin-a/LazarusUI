// RN twins of web/components/listrow and emptystate — ListRow, EmptyState.
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { TOUCH, a11yProps, isRtl, mono, ui, usePressScale, useT, rad, px, sized } from './base'
import { Button } from './buttons'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** List row: an h60 --vsl-s2 settings row — 36 icon chip, title/sub and a trailing value / slot / chevron. */
export function ListRow({
  icon,
  leading,
  title,
  sub,
  value,
  chevron,
  right,
  disabled,
  onClick,
  t: tp,
  ...box
}: {
  /** Icon in the leading chip; leave out for no chip. */
  icon?: IconSource
  /** Any leading node (an avatar), in place of `icon`. */
  leading?: React.ReactNode
  title: string
  sub?: string
  value?: string
  chevron?: boolean
  right?: React.ReactNode
  disabled?: boolean
  onClick?: () => void
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const { state, handlers, transform: scaled } = usePressScale(0.98, disabled)
  const { transform, ...own } = boxStyle(box)
  // With `onClick` a pressable lies under the content, named by its words and read as one button: a control in `right`
  // is then reached on its own, where a pressable around it all would hide it from a screen reader.
  const words = onClick ? { 'aria-hidden': true, style: TOUCH.none } : null
  return (
    <Animated.View
      {...handleProps(box)}
      style={[
        sized(t, {
          alignSelf: 'stretch',
          opacity: disabled ? 0.45 : 1,
          minHeight: 60,
          borderRadius: rad(t, 18),
          backgroundColor: onClick && (state.hovered || state.pressed) ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 8,
          paddingLeft: 12,
          paddingRight: 14,
        }),
        own,
        { transform: scaled(transform) },
      ]}
    >
      {onClick ? (
        <Pressable
          {...a11yProps({ label: [title, sub, value].filter((x) => x != null && x !== '').join(', ') }, disabled)}
          disabled={disabled}
          onPress={onClick}
          {...handlers}
          style={[StyleSheet.absoluteFill, { borderRadius: own.borderRadius ?? px(t, rad(t, 18)) }]}
        />
      ) : null}
      {leading ? (
        <View {...words}>{leading}</View>
      ) : icon ? (
        <View
          {...words}
          style={[
            sized(t, {
              width: 36,
              height: 36,
              borderRadius: rad(t, 12),
              backgroundColor: t.s3,
              alignItems: 'center',
              justifyContent: 'center',
            }),
            words?.style,
          ]}
        >
          <Icon name={icon} size={px(t, 20)} color={t.on} />
        </View>
      ) : null}
      <View {...words} style={[{ flex: 1, minWidth: 0 }, words?.style]}>
        <Text style={sized(t, { ...ui(700), fontSize: 14, color: t.on })}>{title}</Text>
        {sub ? <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{sub}</Text> : null}
      </View>
      {value ? (
        <View {...words}>
          <Text style={sized(t, { ...mono(700), fontSize: 14, color: t.on })}>{value}</Text>
        </View>
      ) : null}
      {onClick && right ? (
        // What takes no press of its own there (a badge) passes it on to the row.
        <View
          onStartShouldSetResponder={() => !disabled}
          onResponderRelease={onClick}
          style={sized(t, { flexDirection: 'row', alignItems: 'center', gap: 12 })}
        >
          {right}
        </View>
      ) : (
        right
      )}
      {chevron ? (
        <View {...words}>
          <Icon name={isRtl() ? 'chevron_left' : 'chevron_right'} size={px(t, 20)} color={t.onVar} />
        </View>
      ) : null}
    </Animated.View>
  )
}

/** Empty state: a centred 32 icon, title, one line and a small tonal action. */
export function EmptyState({
  icon,
  title,
  text,
  action,
  children,
  iconSize,
  t: tp,
  ...box
}: {
  icon?: IconSource
  title: string
  text?: string
  action?: { label: string; onClick: () => void }
  /** Free content under the text, in place of `action`. */
  children?: React.ReactNode
  /** Default 32. */
  iconSize?: number
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  return (
    <View
      {...handleProps(box)}
      style={[
        sized(t, {
          borderRadius: rad(t, 22),
          backgroundColor: t.s2,
          paddingVertical: 28,
          paddingHorizontal: 20,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          alignSelf: 'stretch',
        }),
        boxStyle(box),
      ]}
    >
      {icon ? <Icon name={icon} size={iconSize ?? px(t, 32)} color={t.onVar} /> : null}
      <Text style={sized(t, { ...ui(700), fontSize: 15, color: t.on, textAlign: 'center' })}>{title}</Text>
      {text ? (
        <Text style={sized(t, { ...ui(400), fontSize: 12.5, color: t.onVar, textAlign: 'center' })}>{text}</Text>
      ) : null}
      {children ??
        (action ? (
          <Button variant="tonal" size="small" t={t} onClick={action.onClick}>
            {action.label}
          </Button>
        ) : null)}
    </View>
  )
}
