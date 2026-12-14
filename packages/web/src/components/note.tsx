'use client'
// v2 Note (canon: Tile Settings isNote): a tinted info / warn / ok / crit row with a leading icon.
// Parts: .lz-note[data-tone] · __icon · __text. Tokens: --lz-note-bg · --lz-note-fg · --lz-note-radius 14 ·
// --lz-note-font-size 12.5. A static `role="note"`; pass `role="alert"` for a message that appears in response to an action.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './note.css'

export type NoteTone = 'info' | 'warn' | 'ok' | 'crit'
const NOTE_ICON: Record<NoteTone, string> = { info: 'info', warn: 'dangerous', ok: 'check_circle', crit: 'error' }
export interface NoteProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  tone?: NoteTone
  /** Leading icon (default per tone); `null` hides it. */
  icon?: string | null
  /** Background / text colour overrides (any CSS colour) — same as `--lz-note-bg` / `--lz-note-fg`. */
  bg?: string
  fg?: string
  children: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function Note({ tone = 'info', icon, bg, fg, children, ...props }: NoteProps) {
  const vars: CSSVars = { '--lz-note-bg': bg, '--lz-note-fg': fg }
  const { className, style, rest } = rootProps('lz-note', props, vars)
  return (
    <div role="note" data-tone={tone} {...rest} className={className} style={style}>
      {icon !== null && <Icon className="lz-note__icon" name={icon ?? NOTE_ICON[tone]} />}
      <span className="lz-note__text">{children}</span>
    </div>
  )
}
