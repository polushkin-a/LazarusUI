'use client'
// Menu: a floating --vsl-s1 card of items — icon + label + shortcut, danger rows,
// dividers. Tokens: --vsl-menu-min-width 240 · --vsl-menu-radius 18 · --vsl-menu-bg · --vsl-menu-shadow ·
// --vsl-option-height 40 · --vsl-option-radius 12. Parts: .vsl-menu · __item[data-danger] · __icon · __label ·
// __shortcut · __divider.
import { Slot } from '../render'
import { type HTMLAttributes, type KeyboardEvent, type ReactElement, type Ref, useState } from 'react'
import { useRovingKeys } from '../a11y'
import { Icon, type IconSource } from '../Icon'
import { type NativeProps, rootProps, type StyleProps } from '../system'
import './menu.css'

/** A thing to do. */
export interface MenuAction {
  /** Stable key (defaults to the position). */
  id?: string
  icon?: IconSource
  label: string
  shortcut?: string
  danger?: boolean
  disabled?: boolean
  onClick?: () => void
  /** Makes the item your own link: a router's `<Link to="/x" />`, or an `<a href>`. */
  render?: ReactElement
  divider?: never
}
/** A line between two groups of items. */
export interface MenuDivider {
  divider: true
  id?: string
}
export type MenuEntry = MenuAction | MenuDivider
export interface MenuProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  items: MenuEntry[]
  /** Called on Escape, and when an item is activated, before its `onClick`, so what that opens finds the menu gone: the owner hides the menu and returns focus to its trigger. */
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
  const { className, style, rest } = rootProps('vsl-menu', props)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (e.key === 'Escape' && onClose && !e.defaultPrevented) {
      e.preventDefault()
      onClose()
      return
    }
    roving(e)
    // A button takes Space by itself, a link (`render`) doesn't.
    if (e.key === ' ' && !e.defaultPrevented && e.target instanceof HTMLAnchorElement) {
      e.preventDefault()
      e.target.click()
    }
  }
  return (
    <div role="menu" aria-orientation="vertical" {...rest} onKeyDown={onKey} className={className} style={style}>
      {items.map((it, i) =>
        it.divider ? (
          // biome-ignore lint/a11y/useSemanticElements: an <hr> can't sit in a flex menu card without UA styles fighting it
          <div key={it.id ?? i} className="vsl-menu__divider" role="separator" />
        ) : (
          <Slot
            key={it.id ?? i}
            as="button"
            render={it.render}
            role="menuitem"
            tabIndex={i === stop ? 0 : -1}
            className="vsl-menu__item"
            aria-disabled={it.disabled || undefined}
            data-danger={it.danger || undefined}
            onFocus={() => setActive(i)}
            onClick={() => {
              if (it.disabled) return
              onClose?.()
              it.onClick?.()
            }}
          >
            {it.icon && <Icon className="vsl-menu__icon" name={it.icon} />}
            <span className="vsl-menu__label">{it.label}</span>
            {it.shortcut && <span className="vsl-menu__shortcut">{it.shortcut}</span>}
          </Slot>
        ),
      )}
    </div>
  )
}
