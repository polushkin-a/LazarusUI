// RN twin of web/components/alert — Alert.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { Text, View } from 'react-native'
import type { Theme } from '@unspoken/vessel-ui-core'
import { Icon, type IconSource } from '../icons/Icon'
import { ui, useT, rad, px, sized } from './base'
import { Button, IconButton } from './buttons'
import { boxStyle, handleProps, type StyleProps } from '../system'

export type AlertTone = 'info' | 'ok' | 'warn' | 'crit'

/** Alert: a message that stands in the page — a tinted card with an icon chip, a title, text, an action and an
 * optional close button. Not React Native's own `Alert`, which opens a system dialog. */
export function Alert({
  tone = 'info',
  title,
  children,
  icon,
  action,
  onClose,
  labels: own,
  t: tp,
  ...box
}: {
  tone?: AlertTone
  title?: string
  /** The text under the title. */
  children?: React.ReactNode
  /** Icon in the chip (default per tone); `null` hides it. */
  icon?: IconSource | null
  /** A small text button under the text. */
  action?: { label: string; onClick: () => void }
  /** Shows ✕ when given. */
  onClose?: () => void
  /** `close` names ✕. */
  labels?: LabelsOf<'alert'>
  t?: Theme
} & StyleProps) {
  const labels = useLabels('alert', own)
  const t = useT(tp)
  const l = {
    info: { bg: t.pc, chip: t.primary, fg: t.onPrimary, ink: t.onPc, icon: 'info' },
    ok: { bg: t.okC, chip: t.ok, fg: t.onStatus, ink: t.ok, icon: 'check_circle' },
    warn: { bg: t.warnC, chip: t.warn, fg: t.onStatus, ink: t.warn, icon: 'warning' },
    crit: { bg: t.critC, chip: t.crit, fg: t.onStatus, ink: t.crit, icon: 'error' },
  }[tone]
  const urgent = tone === 'crit' || tone === 'warn'
  return (
    <View
      accessibilityRole={urgent ? 'alert' : undefined}
      accessibilityLiveRegion={urgent ? 'assertive' : 'polite'}
      {...handleProps(box)}
      style={[
        sized(t, {
          alignSelf: 'stretch',
          flexDirection: 'row',
          alignItems: 'flex-start',
          gap: 12,
          padding: 12,
          borderRadius: rad(t, 20),
          backgroundColor: l.bg,
        }),
        boxStyle(box),
      ]}
    >
      {icon === null ? null : (
        <View
          style={sized(t, {
            width: 36,
            height: 36,
            borderRadius: rad(t, 12),
            backgroundColor: l.chip,
            alignItems: 'center',
            justifyContent: 'center',
          })}
        >
          <Icon name={icon ?? l.icon} filled size={px(t, 20)} color={l.fg} />
        </View>
      )}
      <View style={sized(t, { flex: 1, minWidth: 0, minHeight: 36, justifyContent: 'center', gap: 2 })}>
        {title ? (
          <Text style={sized(t, { ...ui(700), fontSize: 14.5, lineHeight: 21, letterSpacing: -0.15, color: t.on })}>
            {title}
          </Text>
        ) : null}
        {children ? (
          <Text style={sized(t, { ...ui(400), fontSize: 13, lineHeight: 19, color: t.on })}>{children}</Text>
        ) : null}
        {action ? (
          // the button's text lines up with the text above it
          <View style={sized(t, { flexDirection: 'row', marginTop: 4, marginStart: -14 })}>
            <Button size="small" variant="text" onClick={action.onClick} t={{ ...t, primary: l.ink }}>
              {action.label}
            </Button>
          </View>
        ) : null}
      </View>
      {onClose ? (
        <IconButton icon="close" size={32} title={labels.close} onClick={onClose} t={{ ...t, onVar: t.on }} />
      ) : null}
    </View>
  )
}
