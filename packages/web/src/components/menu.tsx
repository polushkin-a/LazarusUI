'use client'
// v2 Menu (canon: Ref - Components §26): a floating --s1 card of items — icon + label + shortcut, danger rows,
// dividers. Tokens: --lz-menu-min-width 240 · --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow ·
// --lz-option-height 40 · --lz-option-radius 12. Parts: .lz-menu · __item[data-danger] · __icon · __label · __shortcut ·
// __divider.
import type { HTMLAttributes, KeyboardEvent, Ref } from 'react'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './menu.css'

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
  const { className, style, rest } = rootProps('lz-menu', props)
  return (
    <div role="menu" onKeyDown={move} {...rest} className={className} style={style}>
      {items.map((it, i) =>
        it.divider ? (
          // biome-ignore lint/a11y/useSemanticElements: an <hr> can't sit in a flex menu card without UA styles fighting it
          <div key={`d-${i}`} className="lz-menu__divider" role="separator" />
        ) : (
          <button
            key={it.label}
            type="button"
            role="menuitem"
            className="lz-menu__item"
            disabled={it.disabled}
            data-danger={it.danger || undefined}
            onClick={it.onClick}
          >
            {it.icon && <Icon className="lz-menu__icon" name={it.icon} />}
            <span className="lz-menu__label">{it.label}</span>
            {it.shortcut && <span className="lz-menu__shortcut">{it.shortcut}</span>}
          </button>
        ),
      )}
    </div>
  )
}
