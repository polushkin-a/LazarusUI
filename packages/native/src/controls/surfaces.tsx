// RN twin of web/components/surfaces — ListRow, Menu, Dialog, EmptyState (canon: Ref - Components §25–§28).
import { Modal, Pressable, Text, View } from 'react-native'
import type { Theme } from '@lazarus-ui/core'
import { Icon } from '../icons/Icon'
import { mono, pstate, ui, useT } from './base'

/** List row: an --s2 settings row — icon chip, title/sub and a trailing value / slot / chevron. */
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
}: {
  icon: string
  title: string
  sub?: string
  value?: string
  chevron?: boolean
  right?: React.ReactNode
  disabled?: boolean
  onClick?: () => void
  t?: Theme
}) {
  const t = useT(tp)
  return (
    <Pressable
      disabled={disabled}
      onPress={onClick}
      style={(s) => ({
        minHeight: 60,
        borderRadius: 16,
        backgroundColor: !disabled && pstate(s).hovered ? t.s3 : t.s2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingVertical: 10,
        paddingLeft: 12,
        paddingRight: 16,
        opacity: disabled ? 0.5 : 1,
        alignSelf: 'stretch',
      })}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 12,
          backgroundColor: t.s3,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Icon name={icon} size={20} color={t.on} />
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>{title}</Text>
        {sub ? <Text style={{ ...ui(400), fontSize: 12, color: t.onVar }}>{sub}</Text> : null}
      </View>
      {value ? <Text style={{ ...mono(700), fontSize: 15, color: t.on }}>{value}</Text> : null}
      {right}
      {chevron ? <Icon name="chevron_right" size={22} color={t.onVar} /> : null}
    </Pressable>
  )
}

export interface MenuEntry {
  icon?: string
  label: string
  shortcut?: string
  danger?: boolean
  divider?: boolean
  onClick?: () => void
}

/** Menu: a floating --s1 card of items — icon + label + shortcut, danger rows, dividers. */
export function Menu({ items, t: tp }: { items: MenuEntry[]; t?: Theme }) {
  const t = useT(tp)
  return (
    <View
      style={{
        minWidth: 200,
        alignSelf: 'flex-start',
        borderRadius: 18,
        backgroundColor: t.s1,
        borderWidth: 1,
        borderColor: t.outline,
        padding: 5,
        gap: 1,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 14 },
        shadowOpacity: 0.28,
        shadowRadius: 18,
        elevation: 10,
      }}
    >
      {items.map((it, i) =>
        it.divider ? (
          <View
            key={`d-${i}`}
            style={{ height: 1, marginVertical: 4, marginHorizontal: 8, backgroundColor: t.outline }}
          />
        ) : (
          <Pressable
            key={it.label}
            onPress={it.onClick}
            style={(s) => ({
              height: 40,
              borderRadius: 10,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 12,
              paddingHorizontal: 10,
              backgroundColor: pstate(s).hovered ? (it.danger ? t.critC : t.s2) : 'transparent',
            })}
          >
            {it.icon ? <Icon name={it.icon} size={18} color={it.danger ? t.crit : t.on} /> : null}
            <Text style={{ flex: 1, ...ui(500), fontSize: 14, color: it.danger ? t.crit : t.on }}>{it.label}</Text>
            {it.shortcut ? <Text style={{ ...mono(400), fontSize: 11.5, color: t.onVar }}>{it.shortcut}</Text> : null}
          </Pressable>
        ),
      )}
    </View>
  )
}

/** Dialog: a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm. `inline` draws it in place. */
export function Dialog({
  icon = 'delete',
  tone = 'crit',
  title,
  body,
  cancelLabel = 'Cancel',
  confirmLabel = 'Remove',
  inline,
  onCancel,
  onConfirm,
  t: tp,
}: {
  icon?: string
  tone?: 'crit' | 'primary'
  title: string
  body?: React.ReactNode
  cancelLabel?: string
  confirmLabel?: string
  inline?: boolean
  onCancel?: () => void
  onConfirm?: () => void
  t?: Theme
}) {
  const t = useT(tp)
  const crit = tone === 'crit'
  const card = (
    <Pressable
      onPress={() => {}}
      style={{ width: 320, maxWidth: '100%', borderRadius: 28, backgroundColor: t.s1, padding: 22, gap: 12 }}
    >
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: crit ? t.critC : t.pc,
        }}
      >
        <Icon name={icon} size={21} color={crit ? t.crit : t.onPc} />
      </View>
      <Text style={{ ...ui(800), fontSize: 20, letterSpacing: -0.4, color: t.on }}>{title}</Text>
      {body ? <Text style={{ ...ui(400), fontSize: 14, lineHeight: 20, color: t.onVar }}>{body}</Text> : null}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 10, marginTop: 4 }}>
        <Pressable
          onPress={onCancel}
          style={(s) => ({
            height: 44,
            paddingHorizontal: 16,
            borderRadius: 22,
            justifyContent: 'center',
            backgroundColor: pstate(s).hovered ? t.s2 : 'transparent',
          })}
        >
          <Text style={{ ...ui(700), fontSize: 14, color: t.primary }}>{cancelLabel}</Text>
        </Pressable>
        <Pressable
          onPress={onConfirm}
          style={{
            height: 44,
            paddingHorizontal: 22,
            borderRadius: 22,
            justifyContent: 'center',
            backgroundColor: crit ? t.crit : t.primary,
          }}
        >
          <Text style={{ ...ui(700), fontSize: 14, color: crit ? t.onStatus : t.onPrimary }}>{confirmLabel}</Text>
        </Pressable>
      </View>
    </Pressable>
  )
  const scrim = (
    <Pressable
      onPress={inline ? undefined : onCancel}
      style={{
        flex: inline ? undefined : 1,
        borderRadius: inline ? 28 : 0,
        backgroundColor: t.scrim,
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        alignSelf: inline ? 'stretch' : undefined,
      }}
    >
      {card}
    </Pressable>
  )
  if (inline) return scrim
  return (
    <Modal transparent visible animationType="fade" onRequestClose={onCancel}>
      {scrim}
    </Modal>
  )
}

/** Empty state: a centred icon, title, one line and an action. */
export function EmptyState({
  icon,
  title,
  text,
  action,
  t: tp,
}: {
  icon: string
  title: string
  text?: string
  action?: { label: string; onClick: () => void }
  t?: Theme
}) {
  const t = useT(tp)
  return (
    <View
      style={{
        borderRadius: 22,
        backgroundColor: t.s2,
        paddingVertical: 28,
        paddingHorizontal: 24,
        alignItems: 'center',
        gap: 8,
        alignSelf: 'stretch',
      }}
    >
      <Icon name={icon} size={40} color={t.onVar} />
      <Text style={{ ...ui(700), fontSize: 16, color: t.on, textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ ...ui(400), fontSize: 13, color: t.onVar, textAlign: 'center' }}>{text}</Text> : null}
      {action ? (
        <Pressable
          onPress={action.onClick}
          style={{
            marginTop: 6,
            height: 40,
            paddingHorizontal: 18,
            borderRadius: 20,
            backgroundColor: t.pc,
            justifyContent: 'center',
          }}
        >
          <Text style={{ ...ui(700), fontSize: 13.5, color: t.onPc }}>{action.label}</Text>
        </Pressable>
      ) : null}
    </View>
  )
}
