'use client'
// v2 Menu (canon: Ref - Components §26): a floating --s1 card of items — icon + label + shortcut, danger rows,
// dividers. Tokens: --lz-menu-min-width 240 · --lz-menu-radius 18 · --lz-menu-bg · --lz-menu-shadow ·
// --lz-option-height 40 · --lz-option-radius 12. Parts: .lz-menu · __item[data-danger] · __icon · __label · __shortcut ·
// __divider.
import { type HTMLAttributes, type KeyboardEvent, type Ref, useState } from 'react'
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
  /** Called on Escape and after an item is activated: the owner hides the menu and returns focus to its trigger. */
  onClose?: () => void
  ref?: Ref<HTMLDivElement>
}
/** A menu card (APG menu): one tab stop; ↑/↓ move between items, Home / End jump, typing a letter jumps to the next
 * item that starts with it, Escape calls `onClose`. Disabled items stay focusable (APG) but do nothing. The tab stop
 * stays on the last focused item. */
export function Menu({ items, onClose, onKeyDown, ...props }: MenuProps) {
  const roving = useRovingKeys({
    items: '[role="menuitem"]',
    orientation: 'vertical',
    typeahead: true,
    focusDisabled: true,
  })
  const first = items.findIndex((it) => !it.divider)
  const [active, setActive] = useState(first)
  const stop = items[active] && !items[active].divider ? active : first
  const { className, style, rest } = rootProps('lz-menu', props)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.key === 'Escape' && onClose && !e.defaultPrevented) {
      e.preventDefault()
      onClose()
    } else roving(e)
  }
  return (
    <div role="menu" aria-orientation="vertical" {...rest} onKeyDown={onKey} className={className} style={style}>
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
            aria-disabled={it.disabled || undefined}
            data-danger={it.danger || undefined}
            onFocus={() => setActive(i)}
            onClick={() => {
              if (it.disabled) return
              it.onClick?.()
              onClose?.()
            }}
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
