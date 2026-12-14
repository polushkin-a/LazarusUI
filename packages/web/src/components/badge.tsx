'use client'
// v2 badges (canon: Ref - Components §21): a count / label pill and a status dot.
// Parts: .lz-badge[data-tone][data-compact][data-mono] · __icon; .lz-status-dot[data-tone][data-pulse] · __dot.
// Tokens: --lz-badge-height 24 (compact 20) · --lz-badge-radius · --lz-badge-font-size 12 · --lz-badge-bg ·
// --lz-badge-fg · --lz-dot-size 8 · --lz-dot-color · --lz-dot-ring · --lz-dot-font-size 13.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './badge.css'

export type Tone = 'pc' | 'primary' | 'alert' | 'ok' | 'warn' | 'crit' | 'tertiary' | 'neutral'
export const TONE: Record<Tone, { bg: string; fg: string }> = {
  pc: { bg: 'var(--pc)', fg: 'var(--on-pc)' },
  primary: { bg: 'var(--primary)', fg: 'var(--on-primary)' },
  alert: { bg: 'var(--crit)', fg: 'var(--on-status)' },
  ok: { bg: 'var(--ok-c)', fg: 'var(--ok)' },
  warn: { bg: 'var(--warn-c)', fg: 'var(--warn)' },
  crit: { bg: 'var(--crit-c)', fg: 'var(--crit)' },
  tertiary: { bg: 'var(--tc)', fg: 'var(--on-tc)' },
  neutral: { bg: 'var(--s3)', fg: 'var(--on-var)' },
}

export interface BadgeProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  children?: ReactNode
  tone?: Tone
  icon?: string
  /** The 20px count form. */
  compact?: boolean
  /** Mono digits. */
  mono?: boolean
  /** Background / text colour overrides (any CSS colour) — same as `--lz-badge-bg` / `--lz-badge-fg`. */
  bg?: string
  color?: string
  ref?: Ref<HTMLSpanElement>
}
export function Badge({ children, tone = 'neutral', icon, compact, mono, bg, color, ...props }: BadgeProps) {
  const vars: CSSVars = { '--lz-badge-bg': bg, '--lz-badge-fg': color }
  const { className, style, rest } = rootProps('lz-badge', props, vars)
  return (
    <span
      data-tone={tone}
      data-compact={compact || undefined}
      data-mono={mono || undefined}
      {...rest}
      className={className}
      style={style}
    >
      {icon && <Icon className="lz-badge__icon" name={icon} />}
      {children}
    </span>
  )
}

export interface StatusDotProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  tone?: 'ok' | 'warn' | 'crit'
  /** Dot colour override (any CSS colour) — wins over `tone`; sets `--lz-dot-color` and a matching `--lz-dot-ring`. */
  color?: string
  /** Breathe (a live / connecting state). */
  pulse?: boolean
  children?: ReactNode
  ref?: Ref<HTMLSpanElement>
}
/** A coloured dot with a soft ring, and a label. Static by default: give a dot whose label changes live `role="status"`
 * so screen readers announce the change. */
export function StatusDot({ tone = 'ok', color, pulse, children, ...props }: StatusDotProps) {
  const vars: CSSVars | undefined = color
    ? { '--lz-dot-color': color, '--lz-dot-ring': `color-mix(in srgb, ${color} 25%, transparent)` }
    : undefined
  const { className, style, rest } = rootProps('lz-status-dot', props, vars)
  return (
    <span data-tone={tone} data-pulse={pulse || undefined} {...rest} className={className} style={style}>
      <span className="lz-status-dot__dot" aria-hidden="true" />
      {children}
    </span>
  )
}
