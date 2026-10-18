// v2 surfaces (canon: Ref - Components §25 List row, §26 Menu, §27 Dialog, §28 Empty state).
import styled from 'styled-components'
import { Icon } from '../Icon'

// ── List row (§25): an --s2 settings row with an icon chip, title/sub and a trailing chevron/value/slot. ──
const Row = styled.div<{ $dim?: boolean }>`
  min-height: 60px;
  box-sizing: border-box;
  border-radius: 18px;
  background: var(--s2);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 14px 0 12px;
  cursor: ${(p) => (p.$dim ? 'default' : 'pointer')};
  opacity: ${(p) => (p.$dim ? 0.45 : 1)};
  transition:
    background-color 0.15s var(--fx),
    transform 0.36s var(--sp-fast);
  &:hover {
    background: ${(p) => (p.$dim ? 'var(--s2)' : 'var(--s3)')};
  }
  &:active {
    transform: ${(p) => (p.$dim ? 'none' : 'scale(0.98)')};
  }
`
const Chip = styled.span`
  width: 36px;
  height: 36px;
  flex: none;
  border-radius: 12px;
  background: var(--s3);
  display: grid;
  place-items: center;
`
const Meta = styled.div`
  flex: 1;
  min-width: 0;
`
const RowTitle = styled.div`
  font-size: 14px;
  font-weight: 700;
  color: var(--on);
`
const RowSub = styled.div`
  font-size: 12px;
  color: var(--on-var);
`
const RowValue = styled.span`
  font-family: var(--font-mono);
  font-size: 14px;
  font-weight: 700;
  color: var(--on);
`
export function ListRow({
  icon,
  title,
  sub,
  value,
  chevron,
  right,
  disabled,
  onClick,
}: {
  icon: string
  title: string
  sub?: string
  value?: string
  chevron?: boolean
  right?: React.ReactNode
  disabled?: boolean
  onClick?: () => void
}) {
  return (
    <Row $dim={disabled} onClick={disabled ? undefined : onClick}>
      <Chip>
        <Icon name={icon} size={20} color="var(--on)" />
      </Chip>
      <Meta>
        <RowTitle>{title}</RowTitle>
        {sub && <RowSub>{sub}</RowSub>}
      </Meta>
      {value && <RowValue>{value}</RowValue>}
      {right}
      {chevron && <Icon name="chevron_right" size={20} color="var(--on-var)" />}
    </Row>
  )
}

// ── Menu (§26): a floating --s1 popover of items — icon + label + shortcut, danger rows, dividers. ──
const MenuCard = styled.div`
  display: inline-flex;
  flex-direction: column;
  min-width: 240px;
  box-sizing: border-box;
  border-radius: 18px;
  background: var(--s1);
  box-shadow: 0 0 0 1px var(--outline), 0 14px 36px rgba(0, 0, 0, 0.28);
  padding: 6px;
  gap: 2px;
`
const MenuItem = styled.button<{ $danger?: boolean }>`
  height: 40px;
  border: none;
  background: transparent;
  border-radius: 12px;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 10px;
  cursor: pointer;
  font-family: var(--font-ui);
  font-size: 14px;
  font-weight: ${(p) => (p.$danger ? 600 : 500)};
  color: ${(p) => (p.$danger ? 'var(--crit)' : 'var(--on)')};
  &:hover {
    background: ${(p) => (p.$danger ? 'var(--crit-c)' : 'var(--s2)')};
  }
`
const MenuLabel = styled.span`
  flex: 1;
  text-align: left;
`
const MenuKey = styled.span`
  font-family: var(--font-mono);
  font-size: 11.5px;
  color: var(--on-var);
`
const Divider = styled.div`
  height: 1px;
  margin: 4px 6px;
  background: var(--outline);
`
export interface MenuEntry {
  icon?: string
  label: string
  shortcut?: string
  danger?: boolean
  divider?: boolean
  onClick?: () => void
}
export function Menu({ items }: { items: MenuEntry[] }) {
  return (
    <MenuCard>
      {items.map((it, i) =>
        it.divider ? (
          <Divider key={`d-${i}`} />
        ) : (
          <MenuItem key={it.label} $danger={it.danger} onClick={it.onClick}>
            {it.icon && <Icon name={it.icon} size={19} color="currentColor" />}
            <MenuLabel>{it.label}</MenuLabel>
            {it.shortcut && <MenuKey>{it.shortcut}</MenuKey>}
          </MenuItem>
        ),
      )}
    </MenuCard>
  )
}

// ── Dialog (§27): a confirm modal — scrim + r28 card, icon chip, title, body, Cancel / confirm. ──
const Scrim = styled.div<{ $inline?: boolean }>`
  ${(p) =>
    p.$inline
      ? 'position: relative; border-radius: 24px;'
      : 'position: fixed; inset: 0; z-index: 100; border-radius: 0;'}
  background: var(--scrim);
  display: grid;
  place-items: center;
  padding: 24px;
`
const DialogCard = styled.div`
  width: 320px;
  max-width: 100%;
  box-sizing: border-box;
  border-radius: 28px;
  background: var(--s1);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.3);
  padding: 22px 22px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
`
const DlgChip = styled.span<{ $tone: 'crit' | 'primary' }>`
  width: 40px;
  height: 40px;
  border-radius: 14px;
  display: grid;
  place-items: center;
  background: ${(p) => (p.$tone === 'crit' ? 'var(--crit-c)' : 'var(--pc)')};
`
const DlgTitle = styled.div`
  font-size: 18px;
  font-weight: 800;
  letter-spacing: -0.02em;
  color: var(--on);
`
const DlgBody = styled.div`
  font-size: 13px;
  color: var(--on-var);
  line-height: 1.45;
`
const DlgActions = styled.div`
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 8px;
  margin-top: 6px;
`
const TextBtn = styled.button`
  height: 48px;
  padding: 0 22px;
  border: none;
  background: transparent;
  border-radius: 24px;
  font-family: var(--font-ui);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  color: var(--primary);
  cursor: pointer;
  &:hover {
    background: var(--s2);
  }
`
const ConfirmBtn = styled.button<{ $tone: 'crit' | 'primary' }>`
  height: 48px;
  padding: 0 22px;
  border: none;
  border-radius: 24px;
  font-family: var(--font-ui);
  font-size: 15px;
  font-weight: 700;
  letter-spacing: -0.01em;
  cursor: pointer;
  background: ${(p) => (p.$tone === 'crit' ? 'var(--crit)' : 'var(--primary)')};
  color: ${(p) => (p.$tone === 'crit' ? 'var(--on-status)' : 'var(--on-primary)')};
  &:hover {
    filter: brightness(1.08);
  }
`
export function Dialog({
  icon = 'delete',
  tone = 'crit',
  title,
  body,
  cancelLabel = 'Cancel',
  confirmLabel = 'Remove',
  inline,
  onCancel,
  onConfirm,
}: {
  icon?: string
  tone?: 'crit' | 'primary'
  title: string
  body?: React.ReactNode
  cancelLabel?: string
  confirmLabel?: string
  inline?: boolean
  onCancel?: () => void
  onConfirm?: () => void
}) {
  return (
    <Scrim $inline={inline} onClick={inline ? undefined : onCancel}>
      <DialogCard onClick={(e) => e.stopPropagation()}>
        <DlgChip $tone={tone}>
          <Icon name={icon} size={21} color={tone === 'crit' ? 'var(--crit)' : 'var(--on-pc)'} />
        </DlgChip>
        <DlgTitle>{title}</DlgTitle>
        {body && <DlgBody>{body}</DlgBody>}
        <DlgActions>
          <TextBtn onClick={onCancel}>{cancelLabel}</TextBtn>
          <ConfirmBtn $tone={tone} onClick={onConfirm}>
            {confirmLabel}
          </ConfirmBtn>
        </DlgActions>
      </DialogCard>
    </Scrim>
  )
}

// ── Empty state (§28): a centred icon, title, one line and an action. ──
const EmptyCard = styled.div`
  box-sizing: border-box;
  border-radius: 22px;
  background: var(--s2);
  padding: 28px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  text-align: center;
`
const EmptyTitle = styled.div`
  font-size: 15px;
  font-weight: 700;
  color: var(--on);
`
const EmptyText = styled.div`
  font-size: 12.5px;
  color: var(--on-var);
`
const EmptyBtn = styled.button`
  height: 32px;
  padding: 0 14px;
  border: none;
  border-radius: 16px;
  background: var(--pc);
  color: var(--on-pc);
  font-family: var(--font-ui);
  font-size: 13px;
  font-weight: 700;
  letter-spacing: -0.01em;
  cursor: pointer;
  &:hover {
    filter: brightness(1.08);
  }
`
export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: string
  title: string
  text?: string
  action?: { label: string; onClick: () => void }
}) {
  return (
    <EmptyCard>
      <Icon name={icon} size={32} color="var(--on-var)" />
      <EmptyTitle>{title}</EmptyTitle>
      {text && <EmptyText>{text}</EmptyText>}
      {action && <EmptyBtn onClick={action.onClick}>{action.label}</EmptyBtn>}
    </EmptyCard>
  )
}
