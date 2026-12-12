// v2 List row (canon: Ref - Components §25): an --s2 settings row with an icon chip, title / sub and a trailing
// chevron / value / slot. Tokens: --lz-row-height 60 · --lz-row-radius 18 · --lz-row-bg · --lz-row-bg-hover ·
// --lz-row-title-font-size 14.
import type { HTMLAttributes, ReactNode, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

// ── List row (§25): an --s2 settings row with an icon chip, title/sub and a trailing chevron/value/slot. ──
const Row = styled.div<{ $dim?: boolean }>`
  min-height: ${tok('row-height', 60)};
  box-sizing: border-box;
  border-radius: ${rtok('row-radius', 18)};
  background: var(--lz-row-bg, var(--s2));
  display: flex;
  align-items: center;
  gap: ${sc(12)};
  padding: ${sc(8)} ${sc(14)} ${sc(8)} ${sc(12)};
  font-family: var(--font-ui);
  outline: none;
  cursor: ${(p) => (p.$dim ? 'default' : 'pointer')};
  opacity: ${(p) => (p.$dim ? 0.45 : 1)};
  transition:
    background-color 0.15s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    background: ${(p) => (p.$dim ? 'var(--lz-row-bg, var(--s2))' : 'var(--lz-row-bg-hover, var(--s3))')};
  }
  &:focus-visible {
    box-shadow: inset 0 0 0 2px var(--primary);
  }
  &:active {
    transform: ${(p) => (p.$dim ? 'none' : 'scale(0.98)')};
  }
`
const Chip = styled.span`
  width: ${sc(36)};
  height: ${sc(36)};
  flex: none;
  border-radius: ${rtok('row-chip-radius', 12)};
  background: var(--s3);
  display: grid;
  place-items: center;
`
const Meta = styled.div`
  flex: 1;
  min-width: 0;
`
const RowTitle = styled.div`
  font-size: ${ftok('row-title-font-size', 14)};
  font-weight: 700;
  color: var(--on);
`
const RowSub = styled.div`
  font-size: ${ftok('helper-font-size', 12)};
  color: var(--on-var);
`
const RowValue = styled.span`
  font-family: var(--font-mono);
  font-size: ${ftok('row-title-font-size', 14)};
  font-weight: 700;
  color: var(--on);
`
export interface ListRowProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'onClick'> {
  /** Icon in the leading chip; leave out for no chip. */
  icon?: string
  /** Any leading node (an avatar) — wins over `icon`. */
  leading?: ReactNode
  title: ReactNode
  sub?: ReactNode
  /** A mono value on the right. */
  value?: ReactNode
  /** Trailing chevron (navigates somewhere). */
  chevron?: boolean
  /** Any trailing node (a Toggle, a Badge). */
  right?: ReactNode
  disabled?: boolean
  /** Makes the row a button (focusable, Enter / Space). */
  onClick?: () => void
  ref?: Ref<HTMLDivElement>
}
export function ListRow({
  icon,
  leading,
  title,
  sub,
  value,
  chevron,
  right,
  disabled,
  onClick,
  ...props
}: ListRowProps) {
  const act = disabled ? undefined : onClick
  const { className, style, rest } = rootProps('lz-ListRow', props)
  return (
    <Row
      $dim={disabled}
      role={onClick ? 'button' : undefined}
      tabIndex={act ? 0 : undefined}
      aria-disabled={onClick && disabled ? true : undefined}
      onClick={act}
      onKeyDown={(e) => {
        if (!act || (e.key !== 'Enter' && e.key !== ' ') || e.target !== e.currentTarget) return
        e.preventDefault()
        act()
      }}
      {...rest}
      className={className}
      style={style}
    >
      {leading ??
        (icon && (
          <Chip>
            <Icon name={icon} size={sc(20)} color="var(--on)" />
          </Chip>
        ))}
      <Meta>
        <RowTitle>{title}</RowTitle>
        {sub && <RowSub>{sub}</RowSub>}
      </Meta>
      {value && <RowValue>{value}</RowValue>}
      {right}
      {chevron && <Icon name="chevron_right" size={sc(20)} color="var(--on-var)" />}
    </Row>
  )
}
