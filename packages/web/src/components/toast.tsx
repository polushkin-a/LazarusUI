'use client'
// Toast: an --vsl-s3 card bordered by level, icon chip, title + text, an action, close,
// and a progress bar. Tokens: --vsl-toast-width 340 · --vsl-toast-radius 20 · --vsl-toast-bg · --vsl-toast-shadow ·
// --vsl-toast-title-font-size 14.5 · --vsl-toast-font-size 12.5 · --vsl-toast-chip-radius 12.
// Parts: .vsl-toast[data-level] · __body · __chip · __icon · __meta · __title · __text · __action · __close ·
// __close-icon · __track · __bar[data-auto]. [data-paused] while a pointer or focus holds an `auto` toast.
import { clamp } from '@vessel-ui/core'
import { type HTMLAttributes, type ReactNode, type Ref, useEffect, useRef, useState } from 'react'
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
  /** Run the bar down over `duration` seconds, then call `onClose`. Hovering or focusing the toast pauses it. */
  auto?: boolean
  /** Seconds an `auto` toast stays. Default 5. */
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
  const { className, style, rest } = rootProps('vsl-toast', props)
  // The `auto` countdown: what's left survives re-renders and pauses (WCAG 2.2.1 — a pointer or focus on the toast
  // holds it, so its text and action can be read and reached).
  const [paused, setPaused] = useState(false)
  // Bumped when the time is up: a toast that stays (a queue shows its next message in it) gets a full countdown again.
  const [round, setRound] = useState(0)
  const left = useRef(duration * 1000)
  useEffect(() => {
    left.current = duration * 1000
  }, [duration])
  useEffect(() => {
    if (!auto || !onClose || paused) return
    const t0 = Date.now()
    let up = false
    const id = setTimeout(() => {
      up = true
      left.current = duration * 1000
      setRound((n) => n + 1)
      onClose()
    }, left.current)
    return () => {
      clearTimeout(id)
      if (!up) left.current -= Date.now() - t0
    }
  }, [auto, duration, onClose, paused, round])
  const hold = (on: boolean) => () => auto && setPaused(on)
  const bar: CSSVars = auto ? { '--_dur': `${duration}s` } : { '--_pct': `${clamp(progress * 100, 0, 100)}%` }
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: pointer / focus inside only pause the auto-dismiss timer
    <div
      role={level === 'crit' || level === 'warn' ? 'alert' : 'status'}
      data-level={level}
      data-paused={paused || undefined}
      {...rest}
      className={className}
      style={style}
      onPointerEnter={(e) => {
        rest.onPointerEnter?.(e)
        hold(true)()
      }}
      onPointerLeave={(e) => {
        rest.onPointerLeave?.(e)
        hold(false)()
      }}
      onFocus={(e) => {
        rest.onFocus?.(e)
        hold(true)()
      }}
      onBlur={(e) => {
        rest.onBlur?.(e)
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) hold(false)()
      }}
    >
      <div className="vsl-toast__body">
        <div className="vsl-toast__chip">
          <Icon className="vsl-toast__icon" name={icon ?? ICON[level]} filled />
        </div>
        <div className="vsl-toast__meta">
          <div className="vsl-toast__title">{title}</div>
          {text && <div className="vsl-toast__text">{text}</div>}
        </div>
        {action && (
          <button type="button" className="vsl-toast__action" onClick={action.onClick}>
            {action.label}
          </button>
        )}
        {onClose && (
          <button
            type="button"
            className="vsl-toast__close"
            onClick={onClose}
            title={closeLabel}
            aria-label={closeLabel}
          >
            <Icon className="vsl-toast__close-icon" name="close" />
          </button>
        )}
      </div>
      {!hideProgress && (
        <div className="vsl-toast__track">
          <div key={round} className="vsl-toast__bar" data-auto={auto || undefined} style={bar} />
        </div>
      )}
    </div>
  )
}
