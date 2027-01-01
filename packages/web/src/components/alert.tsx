'use client'
// Alert: a message that stands in the page — a tinted card with an icon chip, a title, text, an action and an
// optional close button. For one line use Note; for a message that comes and goes use Toast.
// crit and warn are `role="alert"` (read at once when they appear), ok and info `role="status"`; pass `role` to change.
// Parts: .vsl-alert[data-tone] · __chip · __icon · __content · __title · __text · __actions · __action · __close.
// Tokens: --vsl-alert-bg · --vsl-alert-radius 20 · --vsl-alert-title-font-size 14.5 · --vsl-alert-font-size 13.
import { useLabels } from '@unspoken/vessel-ui-core/react'
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type NativeProps, rootProps, type StyleProps, shows } from '../system'
import { Button, IconButton } from './buttons'
import './alert.css'

export type AlertTone = 'info' | 'ok' | 'warn' | 'crit'
const ALERT_ICON: Record<AlertTone, string> = { info: 'info', ok: 'check_circle', warn: 'warning', crit: 'error' }

export interface AlertProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  tone?: AlertTone
  title?: ReactNode
  /** The text under the title. */
  children?: ReactNode
  /** Icon in the chip (default per tone); `null` hides it. */
  icon?: IconSource | null
  /** A small text button under the text. */
  action?: { label: string; onClick: () => void }
  /** Shows ✕ when given. */
  onClose?: () => void
  /** `close` names ✕. */
  labels?: LabelsOf<'alert'>
  ref?: Ref<HTMLDivElement>
}
export function Alert({ tone = 'info', title, children, icon, action, onClose, labels: own, ...props }: AlertProps) {
  const labels = useLabels('alert', own)
  const { className, style, rest } = rootProps('vsl-alert', props)
  return (
    <div
      role={tone === 'crit' || tone === 'warn' ? 'alert' : 'status'}
      data-tone={tone}
      {...rest}
      className={className}
      style={style}
    >
      {icon !== null && (
        <span className="vsl-alert__chip">
          <Icon className="vsl-alert__icon" name={icon ?? ALERT_ICON[tone]} filled />
        </span>
      )}
      <div className="vsl-alert__content">
        {shows(title) && <div className="vsl-alert__title">{title}</div>}
        {shows(children) && <div className="vsl-alert__text">{children}</div>}
        {action && (
          <div className="vsl-alert__actions">
            <Button className="vsl-alert__action" size="small" variant="text" onClick={action.onClick}>
              {action.label}
            </Button>
          </div>
        )}
      </div>
      {onClose && (
        <IconButton className="vsl-alert__close" icon="close" size={32} title={labels.close} onClick={onClose} />
      )}
    </div>
  )
}
