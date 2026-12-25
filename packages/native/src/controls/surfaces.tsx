// RN twins of web/components/listrow, menu and emptystate — ListRow, Menu, EmptyState.
import { Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, isRtl, mono, pstate, Squish, ui, useT, rad, px, sized } from './base'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** List row: an h60 --vsl-s2 settings row — 36 icon chip, title/sub and a trailing value / slot / chevron. */
export function ListRow({
  icon,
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
  return (
    <Squish
      box={box}
      scale={disabled ? 1 : 0.98}
      disabled={disabled}
      // A clickable row reads as one button; a static one lets its `right` control be reached on its own.
      a11y={onClick ? { label: [title, sub, value].filter(Boolean).join(', ') } : { role: 'none', accessible: false }}
      onPress={onClick}
      style={({ hovered, pressed }) =>
        sized(t, {
          alignSelf: 'stretch',
          opacity: disabled ? 0.45 : 1,
          minHeight: 60,
          borderRadius: rad(t, 18),
          backgroundColor: !disabled && (hovered || pressed) ? t.s3 : t.s2,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          paddingVertical: 8,
          paddingLeft: 12,
          paddingRight: 14,
        })
      }
    >
      {icon ? (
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
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={sized(t, { ...ui(700), fontSize: 14, color: t.on })}>{title}</Text>
        {sub ? <Text style={sized(t, { ...ui(400), fontSize: 12, color: t.onVar })}>{sub}</Text> : null}
      </View>
      {value ? <Text style={sized(t, { ...mono(700), fontSize: 14, color: t.on })}>{value}</Text> : null}
      {right}
      {chevron ? <Icon name={isRtl() ? 'chevron_left' : 'chevron_right'} size={px(t, 20)} color={t.onVar} /> : null}
    </Squish>
  )
}

export interface MenuEntry {
  icon?: IconSource
  label: string
  shortcut?: string
  danger?: boolean
  divider?: boolean
  disabled?: boolean
  onClick?: () => void
}

/** Menu: a floating --vsl-s1 card of items — icon + label + shortcut, danger rows, dividers. `onClose` runs after an
 * item is picked, as on the DOM menu. */
export function Menu({
  items,
  onClose,
  t: tp,
  ...box
}: { items: MenuEntry[]; onClose?: () => void; t?: Theme } & StyleProps) {
  const t = useT(tp)
  return (
    <View
      accessibilityRole="menu"
      {...handleProps(box)}
      style={[
        sized(t, {
          minWidth: 240,
          alignSelf: 'flex-start',
          borderRadius: rad(t, 18),
          backgroundColor: t.s1,
          borderWidth: 1,
          borderColor: t.outline,
          padding: 5,
          gap: 2,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 14 },
          shadowOpacity: 0.28,
          shadowRadius: 18,
          elevation: 10,
        }),
        boxStyle(box),
      ]}
    >
      {items.map((it, i) =>
        it.divider ? (
          <View
            key={`d-${i}`}
            style={sized(t, { borderTopWidth: 1, marginVertical: 4, marginHorizontal: 6, borderColor: t.outline })}
          />
        ) : (
          <Pressable
            key={it.label}
            {...a11yProps({ role: 'menuitem' }, it.disabled)}
            disabled={it.disabled}
            onPress={() => {
              it.onClick?.()
              onClose?.()
            }}
            style={(s) =>
              sized(t, {
                opacity: it.disabled ? 0.45 : 1,
                minHeight: 40,
                borderRadius: rad(t, 12),
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingHorizontal: 10,
                backgroundColor: pstate(s).hovered ? (it.danger ? t.critC : t.s2) : 'transparent',
              })
            }
          >
            {it.icon ? <Icon name={it.icon} size={px(t, 19)} color={it.danger ? t.crit : t.on} /> : null}
            <Text
              style={sized(t, {
                flex: 1,
                ...ui(it.danger ? 600 : 500),
                fontSize: 14,
                color: it.danger ? t.crit : t.on,
              })}
            >
              {it.label}
            </Text>
            {it.shortcut ? (
              <Text style={sized(t, { ...mono(it.danger ? 600 : 500), fontSize: 11.5, color: t.onVar })}>
                {it.shortcut}
              </Text>
            ) : null}
          </Pressable>
        ),
      )}
    </View>
  )
}

/** Empty state: a centred 32 icon, title, one line and a small tonal action. */
export function EmptyState({
  icon,
  title,
  text,
  action,
  t: tp,
  ...box
}: {
  icon?: IconSource
  title: string
  text?: string
  action?: { label: string; onClick: () => void }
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
      {icon ? <Icon name={icon} size={px(t, 32)} color={t.onVar} /> : null}
      <Text style={sized(t, { ...ui(700), fontSize: 15, color: t.on, textAlign: 'center' })}>{title}</Text>
      {text ? (
        <Text style={sized(t, { ...ui(400), fontSize: 12.5, color: t.onVar, textAlign: 'center' })}>{text}</Text>
      ) : null}
      {action ? (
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
      ) : null}
    </View>
  )
}
