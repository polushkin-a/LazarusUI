// RN twins of web/components/listrow and emptystate — ListRow, EmptyState.
import { Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { isRtl, mono, Squish, ui, useT, rad, px, sized } from './base'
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
  const look = (lit: boolean) =>
    sized(t, {
      alignSelf: 'stretch',
      opacity: disabled ? 0.45 : 1,
      minHeight: 60,
      borderRadius: rad(t, 18),
      backgroundColor: lit ? t.s3 : t.s2,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
      paddingVertical: 8,
      paddingLeft: 12,
      paddingRight: 14,
    })
  const content = (
    <>
      {leading ??
        (icon ? (
          <View
            style={sized(t, {
              width: 36,
              height: 36,
              borderRadius: rad(t, 12),
              backgroundColor: t.s3,
              alignItems: 'center',
              justifyContent: 'center',
            })}
          >
            <Icon name={icon} size={px(t, 20)} color={t.on} />
          </View>
        ) : null)}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={sized(t, { ...ui(700), fontSize: 14, color: t.on })}>{title}</Text>
        {sub ? <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{sub}</Text> : null}
      </View>
      {value ? <Text style={sized(t, { ...mono(700), fontSize: 14, color: t.on })}>{value}</Text> : null}
      {right}
      {chevron ? <Icon name={isRtl() ? 'chevron_left' : 'chevron_right'} size={px(t, 20)} color={t.onVar} /> : null}
    </>
  )
  // A static row answers no press, and its `right` control is reached on its own.
  if (!onClick)
    return (
      <View {...handleProps(box)} style={[look(false), boxStyle(box)]}>
        {content}
      </View>
    )
  return (
    <Squish
      box={box}
      scale={disabled ? 1 : 0.98}
      disabled={disabled}
      // One button, read as a whole.
      a11y={{ label: [title, sub, value].filter(Boolean).join(', ') }}
      onPress={onClick}
      style={({ hovered, pressed }) => look(!disabled && (hovered || pressed))}
    >
      {content}
    </Squish>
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
          <Squish
            onPress={action.onClick}
            style={({ pressed }) =>
              sized(t, {
                minHeight: 32,
                paddingHorizontal: 14,
                borderRadius: rad(t, pressed ? 10 : 16),
                backgroundColor: t.pc,
                justifyContent: 'center',
              })
            }
          >
            <Text style={sized(t, { ...ui(700), fontSize: 13, letterSpacing: -0.13, color: t.onPc })}>
              {action.label}
            </Text>
          </Squish>
        ) : null)}
    </View>
  )
}
