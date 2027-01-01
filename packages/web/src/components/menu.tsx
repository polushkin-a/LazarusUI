'use client'
// Menu: a floating --vsl-s1 card of items — icon + label + shortcut, danger rows, ticks, submenus, headings,
// dividers. Tokens: --vsl-menu-min-width 240 · --vsl-menu-radius 18 · --vsl-menu-bg · --vsl-menu-shadow ·
// --vsl-option-height 40 · --vsl-option-radius 12 · --vsl-z-popover. Parts: .vsl-menu[popover][data-side] ·
// __item[data-danger] · __icon · __label · __shortcut · __check · __more · __group · __heading · __divider.
import { menuRuns } from '@unspoken/vessel-ui-core/internal'
import { type HTMLAttributes, type KeyboardEvent, type Ref, useEffect, useId, useRef, useState } from 'react'
import { chord, composing, isRtl, useFloating, useIsoLayoutEffect, useRovingKeys } from '../a11y'
import { Icon } from '../Icon'
import { Slot } from '../render'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import { isItem, type MenuCheck, type MenuEntry, type MenuItem, type MenuSubmenu } from './menuitems'
import './popover.css'
import './menu.css'

export interface MenuProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>> {
  items: MenuEntry[]
  /** Called on Escape, and when an item is activated, before its `onClick`, so what that opens finds the menu gone: the owner hides the menu and returns focus to its trigger. */
  onClose?: () => void
  ref?: Ref<HTMLDivElement>
}

/** Every kind of item: `menuitem`, `menuitemcheckbox`, `menuitemradio`. */
export const MENU_ITEMS = '[role^="menuitem"]'
/** How long the mouse rests on an item before its submenu opens, or another's closes: on the way to an open submenu
 * it may cross other items. */
const REST = 200

/** A menu card (APG menu): one tab stop; ↑/↓ move between items, Home / End jump, typing a letter jumps to the next
 * item that starts with it, → opens a submenu and ← leaves it, Escape calls `onClose`. Disabled items stay focusable
 * (APG) but do nothing. The tab stop stays on the last focused item. */
export function Menu({ items, onClose, onKeyDown, onFocus, onBlur, onPointerLeave, ref, ...props }: MenuProps) {
  const roving = useRovingKeys({
    items: MENU_ITEMS,
    orientation: 'vertical',
    typeahead: true,
    focusDisabled: true,
    nested: '[role="menu"]',
  })
  const root = useRef<HTMLDivElement>(null)
  const merged = useMergedRef(root, ref)
  const first = items.findIndex(isItem)
  const [active, setActive] = useState(first)
  // The item at that place, or the last one before it.
  const near = items.map(isItem).lastIndexOf(true, Math.max(active, 0))
  const stop = near < 0 ? first : near
  // An item that goes while it has the focus takes that with it, and the keys no longer reach the menu: the one in its
  // place takes it over. React says nothing of such a blur, but of any other it does.
  const inside = useRef(false)
  useIsoLayoutEffect(() => {
    if (!inside.current || document.activeElement !== document.body) return
    const row = root.current?.querySelector<HTMLElement>(`${MENU_ITEMS}[tabindex="0"]`)
    ;(row ?? root.current)?.focus({ preventScroll: true })
  })
  /** The submenu that is open, by the key of its item, and whether the focus goes into it. */
  const [sub, setSub] = useState<{ at: string | number; focus: boolean } | null>(null)
  const rest = useRef<ReturnType<typeof setTimeout>>(undefined)
  const wait = (then?: () => void) => {
    clearTimeout(rest.current)
    if (then) rest.current = setTimeout(then, REST)
  }
  useEffect(() => () => clearTimeout(rest.current), [])
  const show = (next: typeof sub) => {
    wait()
    // The focus isn't lost with the submenu it is in.
    const from = root.current?.querySelector<HTMLElement>('[aria-expanded="true"]')
    if (from?.nextElementSibling?.contains(document.activeElement)) from.focus()
    setSub(next)
  }
  const { className, style, rest: native } = rootProps('vsl-menu', props)
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e)
    if (chord(e)) return
    if (e.key === 'Escape' && onClose && !e.defaultPrevented && !composing(e)) {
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
  const row = (it: MenuEntry, i: number) => {
    const key = it.id ?? i
    // biome-ignore lint/a11y/useSemanticElements: an <hr> can't sit in a flex menu card without UA styles fighting it
    if (!isItem(it)) return <div key={key} className="vsl-menu__divider" role="separator" />
    const pick = () => {
      if (it.disabled) return
      const on = it.checked !== undefined
      if (!(on && it.keepOpen)) {
        // A menu that nobody closes keeps its submenus closed, at least.
        show(null)
        onClose?.()
      }
      if (on) {
        if (!(it.radio && it.checked)) it.onChange?.(!it.checked)
      } else if (!it.items) it.onClick?.()
    }
    const common = {
      tabIndex: i === stop ? 0 : -1,
      onFocus: () => {
        setActive(i)
        if (sub && sub.at !== key) show(null)
        // Back on the item the submenu is of: → goes into it again.
        else if (sub?.focus) setSub({ at: key, focus: false })
      },
    }
    if (!it.items) {
      const shut = sub ? () => wait(() => show(null)) : () => wait()
      return <ItemRow key={key} item={it} {...common} onClick={pick} onPointerEnter={shut} />
    }
    return (
      <Submenu
        key={key}
        item={it}
        {...common}
        open={sub?.at === key && !it.disabled}
        focus={!!sub?.focus}
        onOpen={(focus) => !it.disabled && show({ at: key, focus })}
        onRest={() => sub?.at !== key && wait(() => show(it.disabled ? null : { at: key, focus: false }))}
        onStay={() => wait()}
        onBack={() => show(null)}
        onPick={() => {
          show(null)
          onClose?.()
        }}
      />
    )
  }
  return (
    <div
      role="menu"
      aria-orientation="vertical"
      // With no item left the focus stays here, and Esc works.
      tabIndex={first < 0 ? -1 : undefined}
      {...native}
      ref={merged}
      onKeyDown={onKey}
      onFocus={(e) => {
        onFocus?.(e)
        inside.current = true
      }}
      onBlur={(e) => {
        onBlur?.(e)
        inside.current = false
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e)
        wait()
      }}
      className={className}
      style={style}
    >
      {menuRuns(items).map(({ heading: h, rows }, n) =>
        h ? (
          // biome-ignore lint/a11y/useSemanticElements: a menu groups its items with role="group", not <fieldset>
          <div key={h.id ?? `g${n}`} className="vsl-menu__group" role="group" aria-label={h.heading}>
            <div className="vsl-menu__heading" aria-hidden>
              {h.heading}
            </div>
            {rows.map(([it, i]) => row(it, i))}
          </div>
        ) : (
          rows.map(([it, i]) => row(it, i))
        ),
      )}
    </div>
  )
}

interface ItemRowProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick'> {
  item: MenuItem
  onClick: () => void
  ref?: Ref<HTMLButtonElement>
}
function ItemRow({ item: it, ...props }: ItemRowProps) {
  const check: MenuCheck | false = it.checked !== undefined && it
  const act = it.checked === undefined && !it.items ? it : undefined
  return (
    <Slot
      as="button"
      render={act?.render}
      role={check ? (check.radio ? 'menuitemradio' : 'menuitemcheckbox') : 'menuitem'}
      aria-checked={check ? check.checked : undefined}
      className="vsl-menu__item"
      aria-disabled={it.disabled || undefined}
      data-danger={act?.danger || undefined}
      {...props}
    >
      {it.icon && <Icon className="vsl-menu__icon" name={it.icon} />}
      <span className="vsl-menu__label">{it.label}</span>
      {!it.items && it.shortcut && <span className="vsl-menu__shortcut">{it.shortcut}</span>}
      {check && <span className="vsl-menu__check">{check.checked && <Icon name="check_bold" />}</span>}
      {it.items && <Icon className="vsl-menu__more" name="chevron_right" />}
    </Slot>
  )
}

interface SubmenuProps extends Omit<HTMLAttributes<HTMLElement>, 'onClick'> {
  item: MenuSubmenu
  open: boolean
  /** Whether the focus goes into it when it opens. */
  focus: boolean
  onOpen: (focus: boolean) => void
  /** The mouse came to rest on the item; it came to the submenu. */
  onRest: () => void
  onStay: () => void
  /** Leave it, for the menu it belongs to; something in it was picked. */
  onBack: () => void
  onPick: () => void
}
function Submenu({ item, open, focus, onOpen, onRest, onStay, onBack, onPick, ...row }: SubmenuProps) {
  const id = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const layer = useRef<HTMLDivElement>(null)
  useFloating(trigger, layer, open, { beside: true })
  useIsoLayoutEffect(() => {
    if (open && focus) layer.current?.querySelector<HTMLElement>(MENU_ITEMS)?.focus({ preventScroll: true })
  }, [open, focus])
  const toward = (e: KeyboardEvent, way: 'in' | 'out') =>
    e.key === (isRtl(e.currentTarget as HTMLElement) === (way === 'in') ? 'ArrowLeft' : 'ArrowRight')
  return (
    <>
      <ItemRow
        {...row}
        item={item}
        ref={trigger}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => onOpen(true)}
        onPointerEnter={(e) => e.pointerType === 'mouse' && onRest()}
        onKeyDown={(e) => {
          if (chord(e) || !toward(e, 'in') || e.defaultPrevented) return
          e.preventDefault()
          onOpen(true)
        }}
      />
      {open && (
        <Menu
          id={id}
          ref={layer}
          popover="manual"
          aria-label={item.label}
          items={item.items}
          onPointerEnter={onStay}
          onClose={onPick}
          onKeyDown={(e) => {
            // One of a submenu inside this one is its own.
            if (chord(e) || e.defaultPrevented || composing(e) || (e.key !== 'Escape' && !toward(e, 'out'))) return
            e.preventDefault()
            onBack()
          }}
        />
      )}
    </>
  )
}
