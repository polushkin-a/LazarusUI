'use client'
// badges: a count / label pill and a status dot.
// Parts: .vsl-badge[data-tone][data-compact][data-mono] · __icon; .vsl-status-dot[data-tone][data-pulse] · __dot.
// Tokens: --vsl-badge-height 24 (compact 20) · --vsl-badge-radius · --vsl-badge-font-size 12 · --vsl-badge-bg ·
// --vsl-badge-fg · --vsl-dot-size 8 · --vsl-dot-color · --vsl-dot-ring · --vsl-dot-font-size 13.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './badge.css'

export type Tone = 'pc' | 'primary' | 'alert' | 'ok' | 'warn' | 'crit' | 'tertiary' | 'neutral'

export interface BadgeProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  children?: ReactNode
  tone?: Tone
  icon?: IconSource
  /** The 20px count form. */
  compact?: boolean
  /** Mono digits. */
  mono?: boolean
  /** Background / text colour overrides (any CSS colour) — same as `--vsl-badge-bg` / `--vsl-badge-fg`. */
  color?: string
  textColor?: string
  ref?: Ref<HTMLSpanElement>
}
export function Badge({ children, tone = 'neutral', icon, compact, mono, color, textColor, ...props }: BadgeProps) {
  const vars: CSSVars = { '--vsl-badge-bg': color, '--vsl-badge-fg': textColor }
  const { className, style, rest } = rootProps('vsl-badge', props, vars)
  return (
    <span
      data-tone={tone}
      data-compact={compact || undefined}
      data-mono={mono || undefined}
      {...rest}
      className={className}
      style={style}
    >
      {icon && <Icon className="vsl-badge__icon" name={icon} filled />}
      {children}
    </span>
  )
}

export interface StatusDotProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  tone?: 'ok' | 'warn' | 'crit'
  /** Dot colour override (any CSS colour) — wins over `tone`; sets `--vsl-dot-color` and a matching
   * `--vsl-dot-ring`. */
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
    ? { '--vsl-dot-color': color, '--vsl-dot-ring': `color-mix(in srgb, ${color} 25%, transparent)` }
    : undefined
  const { className, style, rest } = rootProps('vsl-status-dot', props, vars)
  return (
    <span data-tone={tone} data-pulse={pulse || undefined} {...rest} className={className} style={style}>
      <span className="vsl-status-dot__dot" aria-hidden="true" />
      {children}
    </span>
  )
}
