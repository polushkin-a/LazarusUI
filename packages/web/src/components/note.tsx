'use client'
// Note: a tinted info / warn / ok / crit row with a leading icon.
// Parts: .vsl-note[data-tone] · __icon · __text. Tokens: --vsl-note-bg · --vsl-note-fg · --vsl-note-radius 14 ·
// --vsl-note-font-size 12.5. A static `role="note"`; pass `role="alert"` for a message that appears in response to an
// action.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type CSSVars, type NativeProps, rootProps, type StyleProps } from '../system'
import './note.css'

export type NoteTone = 'info' | 'warn' | 'ok' | 'crit'
const NOTE_ICON: Record<NoteTone, string> = { info: 'info', warn: 'warning', ok: 'check_circle', crit: 'error' }
export interface NoteProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  tone?: NoteTone
  /** Leading icon (default per tone); `null` hides it. */
  icon?: IconSource | null
  /** Background / text colour overrides (any CSS colour) — same as `--vsl-note-bg` / `--vsl-note-fg`. */
  color?: string
  textColor?: string
  children: ReactNode
  ref?: Ref<HTMLDivElement>
}
export function Note({ tone = 'info', icon, color, textColor, children, ...props }: NoteProps) {
  const vars: CSSVars = { '--vsl-note-bg': color, '--vsl-note-fg': textColor }
  const { className, style, rest } = rootProps('vsl-note', props, vars)
  return (
    <div role="note" data-tone={tone} {...rest} className={className} style={style}>
      {icon !== null && <Icon className="vsl-note__icon" name={icon ?? NOTE_ICON[tone]} filled />}
      <span className="vsl-note__text">{children}</span>
    </div>
  )
}
