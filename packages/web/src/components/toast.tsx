'use client'
// v2 Toast (canon: Ref - Components §22): an --s3 card bordered by level, icon chip, title + text, an action, close,
// and a progress bar. Tokens: --lz-toast-width 340 · --lz-toast-radius 20 · --lz-toast-bg · --lz-toast-shadow ·
// --lz-toast-title-font-size 14.5 · --lz-toast-font-size 12.5 · --lz-toast-chip-radius 12.
// Parts: .lz-toast[data-level] · __body · __chip · __icon · __meta · __title · __text · __action · __close ·
// __close-icon · __track · __bar[data-auto].
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './toast.css'

export type ToastLevel = 'info' | 'ok' | 'warn' | 'crit'
const ICON: Record<ToastLevel, string> = { info: 'info', ok: 'check_circle', warn: 'warning', crit: 'error' }

export interface ToastProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  level?: ToastLevel
  title: ReactNode
  text?: ReactNode
  /** Leading icon (default per level). */
  icon?: string
  /** Bar fill 0–1 when not `auto`. */
  progress?: number
  /** Run the bar down over `duration` seconds. */
  auto?: boolean
  duration?: number
  /** Hide the bar. */
  hideProgress?: boolean
  action?: { label: string; onClick: () => void }
  /** Shows ✕ when given. */
  onClose?: () => void
  /** Accessible name of ✕ (i18n). */
  closeLabel?: string
  ref?: Ref<HTMLDivElement>
}
export function Toast({
  level = 'info',
  title,
  text,
  icon,
  progress = 1,
  auto,
  duration = 5,
  hideProgress,
  action,
  onClose,
  closeLabel = 'Dismiss',
  ...props
}: ToastProps) {
  const { className, style, rest } = rootProps('lz-toast', props)
  const bar: CSSVars = auto
    ? { '--_dur': `${duration}s` }
    : { '--_pct': `${Math.max(0, Math.min(100, progress * 100))}%` }
  return (
    <div
      role={level === 'crit' || level === 'warn' ? 'alert' : 'status'}
      data-level={level}
      {...rest}
      className={className}
      style={style}
    >
      <div className="lz-toast__body">
        <div className="lz-toast__chip">
          <Icon className="lz-toast__icon" name={icon ?? ICON[level]} />
        </div>
        <div className="lz-toast__meta">
          <div className="lz-toast__title">{title}</div>
          {text && <div className="lz-toast__text">{text}</div>}
        </div>
        {action && (
          <button type="button" className="lz-toast__action" onClick={action.onClick}>
            {action.label}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="lz-toast__close"
            onClick={onClose}
            title={closeLabel}
            aria-label={closeLabel}
          >
            <Icon className="lz-toast__close-icon" name="close" />
          </button>
        )}
      </div>
      {!hideProgress && (
        <div className="lz-toast__track">
          <div className="lz-toast__bar" data-auto={auto || undefined} style={bar} />
        </div>
      )}
    </div>
  )
}
