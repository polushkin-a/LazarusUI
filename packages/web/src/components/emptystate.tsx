// v2 Empty state (canon: Ref - Components §28): a centred icon, title, one line and an action.
// Tokens: --lz-empty-radius 22 · --lz-empty-bg · --lz-empty-title-font-size 15 · --lz-empty-font-size 12.5.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type Size, type StyleProps } from '../system'
import { Button } from './buttons'

// ── Empty state (§28): a centred icon, title, one line and an action. ──
const EmptyCard = styled.div`
  box-sizing: border-box;
  border-radius: ${rtok('empty-radius', 22)};
  background: var(--lz-empty-bg, var(--s2));
  padding: ${sc(28)} ${sc(20)};
  font-family: var(--font-ui);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${sc(8)};
  text-align: center;
`
const EmptyTitle = styled.div`
  font-size: ${ftok('empty-title-font-size', 15)};
  font-weight: 700;
  color: var(--on);
`
const EmptyText = styled.div`
  font-size: ${ftok('empty-font-size', 12.5)};
  color: var(--on-var);
`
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
export function EmptyState({ icon, title, text, action, children, iconSize = sc(32), ...props }: EmptyStateProps) {
  const { className, style, rest } = rootProps('lz-EmptyState', props)
  return (
    <EmptyCard {...rest} className={className} style={style}>
      {icon && <Icon name={icon} size={iconSize} color="var(--on-var)" />}
      <EmptyTitle>{title}</EmptyTitle>
      {text && <EmptyText>{text}</EmptyText>}
      {children ??
        (action && (
          <Button variant="tonal" size="small" onClick={action.onClick}>
            {action.label}
          </Button>
        ))}
    </EmptyCard>
  )
}
