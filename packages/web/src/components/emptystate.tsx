'use client'
// Empty state: a centred icon, title, one line and an action.
// Parts: .vsl-empty-state · __icon · __title · __text. Tokens: --vsl-empty-radius 22 · --vsl-empty-bg ·
// --vsl-empty-title-font-size 15 · --vsl-empty-font-size 12.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon, type IconSource } from '../Icon'
import { type NativeProps, rootProps, type Size, type StyleProps, shows } from '../system'
import { Button } from './buttons'
import './emptystate.css'

export interface EmptyStateProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  icon?: IconSource
  title: ReactNode
  text?: ReactNode
  /** A small tonal button. */
  action?: { label: string; onClick: () => void }
  /** Free content under the text (wins over `action`). */
  children?: ReactNode
  /** Icon size (px or CSS). Default 32. */
  iconSize?: Size
  ref?: Ref<HTMLDivElement>
}
export function EmptyState({ icon, title, text, action, children, iconSize, ...props }: EmptyStateProps) {
  const { className, style, rest } = rootProps('vsl-empty-state', props)
  return (
    <div {...rest} className={className} style={style}>
      {icon && <Icon className="vsl-empty-state__icon" name={icon} size={iconSize} />}
      <div className="vsl-empty-state__title">{title}</div>
      {shows(text) && <div className="vsl-empty-state__text">{text}</div>}
      {children ??
        (action && (
          <Button variant="tonal" size="small" onClick={action.onClick}>
            {action.label}
          </Button>
        ))}
    </div>
  )
}
