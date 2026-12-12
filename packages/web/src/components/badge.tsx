// v2 badges (canon: Ref - Components §21): a count / label pill and a status dot.
// Tokens: --lz-badge-height 24 (compact 20) · --lz-badge-font-size 12 · --lz-dot-size 8.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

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

// `compact` is the 20px mono count; otherwise a 24px chip with an icon.
const BadgePill = styled.span<{ $compact: boolean; $mono: boolean }>`
  height: ${(p) => tok('badge-height', p.$compact ? 20 : 24)};
  box-sizing: border-box;
  padding: 0 ${(p) => sc(p.$compact ? 10 : 9)};
  border-radius: ${(p) => rtok('badge-radius', p.$compact ? 10 : 12)};
  display: inline-flex;
  align-items: center;
  gap: ${sc(5)};
  font-family: ${(p) => (p.$mono ? 'var(--font-mono)' : 'var(--font-ui)')};
  font-size: ${ftok('badge-font-size', 12)};
  font-weight: 700;
  white-space: nowrap;
`
export interface BadgeProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  children?: ReactNode
  tone?: Tone
  icon?: string
  /** The 20px count form. */
  compact?: boolean
  /** Mono digits. */
  mono?: boolean
  /** Background / text colour overrides (any CSS colour). */
  bg?: string
  color?: string
  ref?: Ref<HTMLSpanElement>
}
export function Badge({ children, tone = 'neutral', icon, compact, mono, bg, color, ...props }: BadgeProps) {
  const fg = color ?? TONE[tone].fg
  const { className, style, rest } = rootProps(`lz-Badge lz-Badge--${tone}`, props, {
    background: bg ?? TONE[tone].bg,
    color: fg,
  })
  return (
    <BadgePill $compact={!!compact} $mono={!!mono} {...rest} className={className} style={style}>
      {icon && <Icon name={icon} size={sc(14)} color={fg} />}
      {children}
    </BadgePill>
  )
}

// ── Status dot: a coloured dot with a soft ring + label. ──
const DotRow = styled.span`
  display: inline-flex;
  align-items: center;
  gap: ${sc(7)};
  font-family: var(--font-ui);
  font-size: ${ftok('dot-font-size', 13)};
  font-weight: 600;
  color: var(--on);
`
const Dot = styled.span<{ $c: string; $ring: string; $pulse?: boolean }>`
  width: ${tok('dot-size', 8)};
  height: ${tok('dot-size', 8)};
  flex: none;
  border-radius: 50%;
  background: ${(p) => p.$c};
  box-shadow: 0 0 0 ${sc(3)} ${(p) => p.$ring};
  ${(p) => (p.$pulse ? 'animation: lzPulse 1.6s ease-in-out infinite;' : '')}
`
export interface StatusDotProps extends StyleProps, NativeProps<HTMLAttributes<HTMLSpanElement>> {
  tone?: 'ok' | 'warn' | 'crit'
  /** Dot colour override (any CSS colour) — wins over `tone`. */
  color?: string
  /** Breathe (a live / connecting state). */
  pulse?: boolean
  children?: ReactNode
  ref?: Ref<HTMLSpanElement>
}
export function StatusDot({ tone = 'ok', color, pulse, children, ...props }: StatusDotProps) {
  const { className, style, rest } = rootProps('lz-StatusDot', props)
  return (
    <DotRow role="status" {...rest} className={className} style={style}>
      <Dot
        $c={color ?? `var(--${tone})`}
        $ring={color ? `color-mix(in srgb, ${color} 25%, transparent)` : `var(--${tone}-c)`}
        $pulse={pulse}
      />
      {children}
    </DotRow>
  )
}
