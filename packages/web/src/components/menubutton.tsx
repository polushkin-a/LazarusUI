'use client'
// MenuButton: a button that opens a Menu next to it (APG menu button). Enter, Space, a press and ↓ open it on the first
// item, ↑ on the last; Esc and picking an item bring focus back to the button; Tab and a press outside close it.
// Parts: .vsl-popover-anchor · .vsl-menu.vsl-menu-button__menu. Tokens: Menu's own · --vsl-z-popover.
import { type KeyboardEvent, useRef } from 'react'
import { chord, composing } from '../a11y'
import { type PopupProps, usePopup } from '../overlay'
import { useMergedRef } from '../system'
import { Menu, MENU_ITEMS, type MenuProps } from './menu'
import './popover.css'

export interface MenuButtonProps extends PopupProps, Omit<MenuProps, 'onClose' | 'popover' | 'id' | 'role'> {}
/** A menu that opens from a button. Props other than the trigger's and the popup's own go on the `Menu`. */
export function MenuButton({
  trigger,
  open: openProp,
  defaultOpen,
  onOpenChange,
  side,
  align,
  offset,
  ref,
  className,
  onKeyDown,
  ...menu
}: MenuButtonProps) {
  const last = useRef(false)
  const p = usePopup({ trigger, open: openProp, defaultOpen, onOpenChange, side, align, offset }, 'menu', (l) => {
    const items = l.querySelectorAll<HTMLElement>(MENU_ITEMS)
    return items[last.current ? items.length - 1 : 0]
  })
  const layer = useMergedRef(p.layerProps.ref, ref)
  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const own = (e.target as HTMLElement).id === p.triggerId
    if (composing(e) || chord(e)) return
    if (own && !p.open && !e.defaultPrevented && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      e.preventDefault()
      last.current = e.key === 'ArrowUp'
      p.setOpen(true)
    } else p.root.onKeyDown(e)
  }
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: keys and focus of the button and the menu bubble up to one handler
    <span
      className="vsl-popover-anchor"
      {...p.root}
      onKeyDown={onKey}
      onClickCapture={() => {
        last.current = false
      }}
    >
      {p.trigger}
      {p.open && (
        <Menu
          aria-labelledby={menu['aria-label'] ? undefined : p.triggerId}
          {...menu}
          {...p.layerProps}
          ref={layer}
          className={['vsl-menu-button__menu', className].filter(Boolean).join(' ')}
          onClose={p.close}
          onKeyDown={(e) => {
            onKeyDown?.(e)
            // Close, and let the Tab carry on from the button.
            if (e.key === 'Tab' && !e.defaultPrevented) p.close()
          }}
        />
      )}
    </span>
  )
}
