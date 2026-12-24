// RN twin of web/components/surfaces — ListRow, Menu, Dialog, EmptyState.
import { useLabels } from '@vessel-ui/core/react'
import { KeyboardAvoidingView, Modal, Pressable, Text, View } from 'react-native'
import type { Theme } from '@vessel-ui/core'
import { Icon, type IconSource } from '../icons/Icon'
import { a11yProps, mono, pstate, Squish, ui, useT, rad } from './base'
import { Button } from './buttons'
import { useInsets } from '../theme/insets'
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
      style={({ hovered, pressed }) => ({
        alignSelf: 'stretch',
        opacity: disabled ? 0.45 : 1,
        minHeight: 60,
        borderRadius: rad(t, 18),
        backgroundColor: !disabled && (hovered || pressed) ? t.s3 : t.s2,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
        paddingLeft: 12,
        paddingRight: 14,
      })}
    >
      {icon ? (
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: rad(t, 12),
            backgroundColor: t.s3,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Icon name={icon} size={20} color={t.on} />
        </View>
      ) : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={{ ...ui(700), fontSize: 14, color: t.on }}>{title}</Text>
        {sub ? <Text style={{ ...ui(400), fontSize: 12, color: t.onVar }}>{sub}</Text> : null}
      </View>
      {value ? <Text style={{ ...mono(700), fontSize: 14, color: t.on }}>{value}</Text> : null}
      {right}
      {chevron ? <Icon name="chevron_right" size={20} color={t.onVar} /> : null}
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
        {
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
        },
        boxStyle(box),
      ]}
    >
      {items.map((it, i) =>
        it.divider ? (
          <View
            key={`d-${i}`}
            style={{ height: 1, marginVertical: 4, marginHorizontal: 6, backgroundColor: t.outline }}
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
            style={(s) => ({
              opacity: it.disabled ? 0.45 : 1,
              height: 40,
              borderRadius: rad(t, 12),
              flexDirection: 'row',
              alignItems: 'center',
              gap: 10,
              paddingHorizontal: 10,
              backgroundColor: pstate(s).hovered ? (it.danger ? t.critC : t.s2) : 'transparent',
            })}
          >
            {it.icon ? <Icon name={it.icon} size={19} color={it.danger ? t.crit : t.on} /> : null}
            <Text style={{ flex: 1, ...ui(it.danger ? 600 : 500), fontSize: 14, color: it.danger ? t.crit : t.on }}>
              {it.label}
            </Text>
            {it.shortcut ? (
              <Text style={{ ...mono(it.danger ? 600 : 500), fontSize: 11.5, color: t.onVar }}>{it.shortcut}</Text>
            ) : null}
          </Pressable>
        ),
      )}
    </View>
  )
}

/** Dialog: a modal with a question — scrim + r28 card, icon chip, title, text, Cancel / confirm. `inline` draws it in
 * place. */
export function Dialog({
  open,
  icon,
  tone = 'primary',
  title,
  text,
  children,
  cancelLabel,
  confirmLabel,
  inline,
  onClose,
  onConfirm,
  t: tp,
  ...box
}: {
  open: boolean
  /** Cancel, Android's back and a press on the scrim ask for this; set `open` to false in it. */
  onClose?: () => void
  /** The confirm button. */
  onConfirm?: () => void
  /** Icon in a chip above the title. */
  icon?: IconSource
  /** `crit`: it destroys something (a red confirm button). Default `primary`. */
  tone?: 'crit' | 'primary'
  title: string
  text?: React.ReactNode
  /** Free content between the text and the buttons. */
  children?: React.ReactNode
  /** Default: `labels.dialog` of the VesselProvider, "Cancel" and "OK". Say what happens: "Delete", "Send". */
  cancelLabel?: string
  confirmLabel?: string
  inline?: boolean
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const labels = useLabels('dialog')
  const crit = tone === 'crit'
  const safe = useInsets()
  const clear = {
    paddingTop: Math.max(24, safe.top),
    paddingBottom: Math.max(24, safe.bottom),
    paddingLeft: Math.max(24, safe.left),
    paddingRight: Math.max(24, safe.right),
  }
  const card = (
    // Swallows taps so they don't reach the scrim; the card itself is a container, not a control.
    <Pressable
      accessible={false}
      tabIndex={-1}
      accessibilityViewIsModal
      onPress={() => {}}
      {...handleProps(box)}
      style={[
        {
          width: 320,
          maxWidth: '100%',
          borderRadius: rad(t, 28),
          backgroundColor: t.s1,
          paddingTop: 22,
          paddingHorizontal: 22,
          paddingBottom: 18,
          gap: 10,
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 18 },
          shadowOpacity: 0.3,
          shadowRadius: 22,
          elevation: 12,
        },
        boxStyle(box),
      ]}
    >
      {icon ? (
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: rad(t, 14),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: crit ? t.critC : t.pc,
          }}
        >
          <Icon name={icon} size={21} filled color={crit ? t.crit : t.onPc} />
        </View>
      ) : null}
      <Text accessibilityRole="header" style={{ ...ui(800), fontSize: 18, letterSpacing: -0.36, color: t.on }}>
        {title}
      </Text>
      {text ? <Text style={{ ...ui(400), fontSize: 13, lineHeight: 19, color: t.onVar }}>{text}</Text> : null}
      {children}
      <View style={{ flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: 8, marginTop: 6 }}>
        <Button variant="text" onClick={onClose} t={t}>
          {cancelLabel ?? labels.cancel}
        </Button>
        <Button variant={crit ? 'danger' : 'filled'} onClick={onConfirm} t={t}>
          {confirmLabel ?? labels.confirm}
        </Button>
      </View>
    </Pressable>
  )
  const scrim = (
    <Pressable
      accessible={false}
      tabIndex={-1}
      onPress={inline ? undefined : onClose}
      style={{
        flex: inline ? undefined : 1,
        borderRadius: rad(t, inline ? 24 : 0),
        backgroundColor: inline ? t.scrim : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        ...(inline ? { padding: 24 } : clear),
        alignSelf: inline ? 'stretch' : undefined,
      }}
    >
      {card}
    </Pressable>
  )
  if (inline) return open ? scrim : null
  return (
    <Modal transparent visible={open} animationType="fade" onRequestClose={onClose}>
      {/* The scrim covers the screen; the card is centred in what a keyboard leaves of it. */}
      <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: t.scrim }}>
        {scrim}
      </KeyboardAvoidingView>
    </Modal>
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
        {
          borderRadius: rad(t, 22),
          backgroundColor: t.s2,
          paddingVertical: 28,
          paddingHorizontal: 20,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          alignSelf: 'stretch',
        },
        boxStyle(box),
      ]}
    >
      {icon ? <Icon name={icon} size={32} color={t.onVar} /> : null}
      <Text style={{ ...ui(700), fontSize: 15, color: t.on, textAlign: 'center' }}>{title}</Text>
      {text ? <Text style={{ ...ui(400), fontSize: 12.5, color: t.onVar, textAlign: 'center' }}>{text}</Text> : null}
      {action ? (
        <Squish
          onPress={action.onClick}
          style={({ pressed }) => ({
            height: 32,
            paddingHorizontal: 14,
            borderRadius: rad(t, pressed ? 10 : 16),
            backgroundColor: t.pc,
            justifyContent: 'center',
          })}
        >
          <Text style={{ ...ui(700), fontSize: 13, letterSpacing: -0.13, color: t.onPc }}>{action.label}</Text>
        </Squish>
      ) : null}
    </View>
  )
}
