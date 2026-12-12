// v2 Menu (canon: Ref - Components §26): a floating --s1 card of items — icon + label + shortcut, danger rows,
// dividers. Tokens: --lz-menu-min-width 240 · --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow ·
// --lz-option-height 40 · --lz-option-radius 12.
import type { HTMLAttributes, KeyboardEvent, Ref } from 'react'
import styled from 'styled-components'
import { Icon } from '../Icon'
import { ftok, type NativeProps, rootProps, rtok, sc, type StyleProps, tok } from '../system'

// ── Menu (§26): a floating --s1 popover of items — icon + label + shortcut, danger rows, dividers. ──
const MenuCard = styled.div`
  display: inline-flex;
  flex-direction: column;
  min-width: ${tok('menu-min-width', 240)};
  box-sizing: border-box;
  border-radius: ${rtok('menu-radius', 18)};
  background: var(--lz-menu-bg, var(--s1));
  box-shadow: 0 0 0 1px var(--outline), var(--lz-menu-shadow, 0 14px 36px rgba(0, 0, 0, 0.28));
  padding: ${sc(6)};
  gap: ${sc(2)};
`
const MenuItem = styled.button<{ $danger?: boolean }>`
  min-height: ${tok('option-height', 40)};
  border: none;
  background: transparent;
  border-radius: ${rtok('option-radius', 12)};
  display: flex;
  align-items: center;
  gap: ${sc(10)};
  padding: 0 ${sc(10)};
  cursor: pointer;
  outline: none;
  font-family: var(--font-ui);
  font-size: ${ftok('field-font-size', 14)};
  font-weight: ${(p) => (p.$danger ? 600 : 500)};
  color: ${(p) => (p.$danger ? 'var(--crit)' : 'var(--on)')};
  &:hover,
  &:focus-visible {
    background: ${(p) => (p.$danger ? 'var(--crit-c)' : 'var(--s2)')};
  }
  &:disabled {
    opacity: 0.45;
    cursor: default;
  }
`
const MenuLabel = styled.span`
  flex: 1;
  text-align: left;
`
const MenuKey = styled.span`
  font-family: var(--font-mono);
  font-size: ${ftok('hint-font-size', 11.5)};
  color: var(--on-var);
`
const Divider = styled.div`
  height: 1px;
  margin: ${sc(4)} ${sc(6)};
  background: var(--outline);
`
export interface MenuEntry {
  icon?: string
  label: string
  shortcut?: string
  danger?: boolean
  divider?: boolean
  disabled?: boolean
  onClick?: () => void
}
export interface MenuProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  items: MenuEntry[]
  ref?: Ref<HTMLDivElement>
}
/** A menu card. Keyboard: ↑/↓ move between items, Home / End jump. */
export function Menu({ items, ...props }: MenuProps) {
  const move = (e: KeyboardEvent<HTMLDivElement>) => {
    const all = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')]
    const at = all.indexOf(document.activeElement as HTMLButtonElement)
    const next =
      e.key === 'ArrowDown'
        ? at + 1
        : e.key === 'ArrowUp'
          ? at - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? all.length - 1
              : null
    if (next === null) return
    e.preventDefault()
    all[(next + all.length) % all.length]?.focus()
  }
  const { className, style, rest } = rootProps('lz-Menu', props)
  return (
    <MenuCard role="menu" onKeyDown={move} {...rest} className={className} style={style}>
      {items.map((it, i) =>
        it.divider ? (
          <Divider key={`d-${i}`} role="separator" />
        ) : (
          <MenuItem
            key={it.label}
            type="button"
            role="menuitem"
            disabled={it.disabled}
            $danger={it.danger}
            onClick={it.onClick}
          >
            {it.icon && <Icon name={it.icon} size={sc(19)} color="currentColor" />}
            <MenuLabel>{it.label}</MenuLabel>
            {it.shortcut && <MenuKey>{it.shortcut}</MenuKey>}
          </MenuItem>
        ),
      )}
    </MenuCard>
  )
}
