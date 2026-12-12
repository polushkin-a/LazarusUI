// v2 Toast (canon: Ref - Components §22): an --s3 card bordered by level, icon chip, title + text, an action, close,
// and a progress bar. Tokens: --lz-toast-width 340 · --lz-toast-radius 20 · --lz-toast-bg · --lz-toast-shadow ·
// --lz-toast-title-font-size 14.5 · --lz-toast-font-size 12.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

// ── Toast: --s3 card bordered by level, icon chip, title + text, close, and a 5 s progress bar. ──
export type ToastLevel = 'info' | 'ok' | 'warn' | 'crit'
const LEVEL: Record<ToastLevel, { ring: string; chipBg: string; chipFg: string; icon: string; bar: string }> = {
  info: { ring: 'var(--primary)', chipBg: 'var(--pc)', chipFg: 'var(--on-pc)', icon: 'info', bar: 'var(--primary)' },
  ok: { ring: 'var(--ok)', chipBg: 'var(--ok-c)', chipFg: 'var(--ok)', icon: 'check_circle', bar: 'var(--ok)' },
  warn: { ring: 'var(--warn)', chipBg: 'var(--warn-c)', chipFg: 'var(--warn)', icon: 'warning', bar: 'var(--warn)' },
  crit: { ring: 'var(--crit)', chipBg: 'var(--crit-c)', chipFg: 'var(--crit)', icon: 'error', bar: 'var(--crit)' },
}
const ToastCard = styled.div<{ $ring: string }>`
  width: ${tok('toast-width', 340)};
  max-width: 100%;
  box-sizing: border-box;
  border-radius: ${rtok('toast-radius', 20)};
  background: var(--lz-toast-bg, var(--s3));
  border: 1.5px solid ${(p) => p.$ring};
  box-shadow: var(--lz-toast-shadow, 0 12px 32px rgba(0, 0, 0, 0.22));
  overflow: hidden;
`
const ToastBody = styled.div`
  display: flex;
  align-items: flex-start;
  gap: ${sc(12)};
  padding: ${sc(12)} ${sc(8)} ${sc(10)} ${sc(12)};
`
const ToastChip = styled.div<{ $bg: string }>`
  width: ${sc(34)};
  height: ${sc(34)};
  flex: none;
  border-radius: ${rtok('toast-chip-radius', 12)};
  background: ${(p) => p.$bg};
  display: grid;
  place-items: center;
`
const ToastMeta = styled.div`
  flex: 1;
  min-width: 0;
  padding-top: 1px;
`
const ToastTitle = styled.div`
  font-family: var(--font-ui);
  font-size: ${ftok('toast-title-font-size', 14.5)};
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--on);
`
const ToastText = styled.div`
  font-family: var(--font-ui);
  font-size: ${ftok('toast-font-size', 12.5)};
  color: var(--on-var);
  line-height: 1.4;
  margin-top: 2px;
`
const ToastAction = styled.button`
  height: ${sc(30)};
  align-self: center;
  border: none;
  background: transparent;
  padding: 0 ${sc(10)};
  border-radius: ${sc(15)};
  font-family: var(--font-ui);
  font-size: ${ftok('button-font-size', 13)};
  font-weight: 700;
  color: var(--primary);
  cursor: pointer;
  &:hover {
    background: var(--s2);
  }
`
const ToastClose = styled.button`
  width: ${sc(30)};
  height: ${sc(30)};
  flex: none;
  border: none;
  background: transparent;
  border-radius: 50%;
  color: var(--on-var);
  display: grid;
  place-items: center;
  cursor: pointer;
  &:hover {
    color: var(--on);
    background: var(--s2);
  }
`
const ToastBarTrack = styled.div`
  height: ${sc(3)};
  margin: 0 ${sc(14)} ${sc(10)};
  border-radius: 2px;
  background: var(--track);
  overflow: hidden;
`
const ToastBar = styled.div<{ $c: string; $pct: number; $auto?: boolean; $dur: number }>`
  height: ${sc(3)};
  width: ${(p) => (p.$auto ? '100%' : `${p.$pct}%`)};
  border-radius: 2px;
  background: ${(p) => p.$c};
  transform-origin: left;
  ${(p) => (p.$auto ? `animation: lzToastBar ${p.$dur}s linear forwards;` : '')}
`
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
  const l = LEVEL[level]
  const { className, style, rest } = rootProps(`lz-Toast lz-Toast--${level}`, props)
  return (
    <ToastCard
      role={level === 'crit' || level === 'warn' ? 'alert' : 'status'}
      $ring={l.ring}
      {...rest}
      className={className}
      style={style}
    >
      <ToastBody>
        <ToastChip $bg={l.chipBg}>
          <Icon name={icon ?? l.icon} size={sc(20)} color={l.chipFg} />
        </ToastChip>
        <ToastMeta>
          <ToastTitle>{title}</ToastTitle>
          {text && <ToastText>{text}</ToastText>}
        </ToastMeta>
        {action && (
          <ToastAction type="button" onClick={action.onClick}>
            {action.label}
          </ToastAction>
        )}
        {onClose && (
          <ToastClose type="button" onClick={onClose} title={closeLabel} aria-label={closeLabel}>
            <Icon name="close" size={sc(18)} color="currentColor" />
          </ToastClose>
        )}
      </ToastBody>
      {!hideProgress && (
        <ToastBarTrack>
          <ToastBar $c={l.bar} $pct={Math.max(0, Math.min(100, progress * 100))} $auto={auto} $dur={duration} />
        </ToastBarTrack>
      )}
    </ToastCard>
  )
}
