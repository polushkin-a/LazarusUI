'use client'
// v2 Menu (canon: Ref - Components §26): a floating --s1 card of items — icon + label + shortcut, danger rows,
// dividers. Tokens: --lz-menu-min-width 240 · --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow ·
// --lz-option-height 40 · --lz-option-radius 12. Parts: .lz-menu · __item[data-danger] · __icon · __label · __shortcut ·
// __divider.
import { type HTMLAttributes, type Ref, useState } from 'react'
import { useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './menu.css'

export interface MenuEntry {
  /** Stable key (defaults to the position and label). */
  id?: string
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
/** A menu card (APG menu): one tab stop; ↑/↓ move between items, Home / End jump, typing a letter jumps to the next
 * item that starts with it. The tab stop stays on the last focused item. */
export function Menu({ items, ...props }: MenuProps) {
  const onKey = useRovingKeys({ items: '[role="menuitem"]', orientation: 'vertical', typeahead: true })
  const first = items.findIndex((it) => !it.divider && !it.disabled)
  const [active, setActive] = useState(first)
  const stop = items[active] && !items[active].divider && !items[active].disabled ? active : first
  const { className, style, rest } = rootProps('lz-menu', props)
  return (
    <div role="menu" aria-orientation="vertical" onKeyDown={onKey} {...rest} className={className} style={style}>
      {items.map((it, i) =>
        it.divider ? (
          // biome-ignore lint/a11y/useSemanticElements: an <hr> can't sit in a flex menu card without UA styles fighting it
          <div key={it.id ?? `d-${i}`} className="lz-menu__divider" role="separator" />
        ) : (
          <button
            key={it.id ?? `${i}-${it.label}`}
            type="button"
            role="menuitem"
            tabIndex={i === stop ? 0 : -1}
            className="lz-menu__item"
            disabled={it.disabled}
            data-danger={it.danger || undefined}
            onFocus={() => setActive(i)}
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
