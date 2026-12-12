// v2 Note (canon: Tile Settings isNote): a tinted info / warn / ok / crit row with a leading icon.
// Tokens: --lz-note-radius 14 · --lz-note-font-size 12.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps } from '../system'

// ── Note (isNote): a tinted info/warn/ok row with a leading icon. ──
const NoteRow = styled.div<{ $bg: string; $fg: string }>`
  display: flex;
  gap: ${sc(8)};
  align-items: flex-start;
  padding: ${sc(10)} ${sc(12)};
  border-radius: ${rtok('note-radius', 14)};
  background: ${(p) => p.$bg};
  color: ${(p) => p.$fg};
  font-family: var(--font-ui);
  font-size: ${ftok('note-font-size', 12.5)};
  line-height: 1.45;
`
export type NoteTone = 'info' | 'warn' | 'ok' | 'crit'
const NOTE_TONE: Record<NoteTone, { bg: string; fg: string; icon: string }> = {
  info: { bg: 'var(--s2)', fg: 'var(--on-var)', icon: 'info' },
  warn: { bg: 'var(--warn-c)', fg: 'var(--warn)', icon: 'dangerous' },
  ok: { bg: 'var(--ok-c)', fg: 'var(--ok)', icon: 'check_circle' },
  crit: { bg: 'var(--crit-c)', fg: 'var(--crit)', icon: 'error' },
}
export interface NoteProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  tone?: NoteTone
  /** Leading icon (default per tone); `null` hides it. */
  icon?: string | null
  /** Background / text colour overrides. */
  bg?: string
  fg?: string
  children: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function Note({ tone = 'info', icon, bg, fg, children, ...props }: NoteProps) {
  const t = NOTE_TONE[tone]
  const { className, style, rest } = rootProps(`lz-Note lz-Note--${tone}`, props)
  return (
    <NoteRow
      role={tone === 'warn' || tone === 'crit' ? 'alert' : 'note'}
      $bg={bg ?? t.bg}
      $fg={fg ?? t.fg}
      {...rest}
      className={className}
      style={style}
    >
      {icon !== null && <Icon name={icon ?? t.icon} size={sc(17)} />}
      <span>{children}</span>
    </NoteRow>
  )
}
