'use client'
// v2 Empty state (canon: Ref - Components §28): a centred icon, title, one line and an action.
// Parts: .lz-empty-state · __icon · __title · __text. Tokens: --lz-empty-radius 22 · --lz-empty-bg ·
// --lz-empty-title-font-size 15 · --lz-empty-font-size 12.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type Size, type StyleProps } from '../system'
import { Button } from './buttons'
import './emptystate.css'

export interface EmptyStateProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  icon?: string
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
  const { className, style, rest } = rootProps('lz-empty-state', props)
  return (
    <div {...rest} className={className} style={style}>
      {icon && <Icon className="lz-empty-state__icon" name={icon} size={iconSize} />}
      <div className="lz-empty-state__title">{title}</div>
      {text && <div className="lz-empty-state__text">{text}</div>}
      {children ??
        (action && (
          <Button variant="tonal" size="small" onClick={action.onClick}>
            {action.label}
          </Button>
        ))}
    </div>
  )
}
