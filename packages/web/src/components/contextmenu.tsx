'use client'
// ContextMenu: an area with a Menu of its own in place of the browser's: a right click, a long press or the keyboard's
// menu key (Shift+F10) opens it there. Esc and picking an item bring the focus back; Tab and a press outside close it.
// Parts: .vsl-context-menu · .vsl-menu.vsl-context-menu__menu. Tokens: Menu's own.
import type { LabelsOf } from '@unspoken/vessel-ui-core'
import { useLabels } from '@unspoken/vessel-ui-core/react'
import {
  type HTMLAttributes,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type Ref,
  type TouchEvent,
  useEffect,
  useRef,
  useState,
} from 'react'
import { useLayer } from '../overlay'
import { type NativeProps, rootProps, type StyleProps, useMergedRef } from '../system'
import { MENU_ITEMS, Menu } from './menu'
import type { MenuEntry } from './menuitems'
import './contextmenu.css'

export interface ContextMenuProps extends StyleProps, NativeProps<HTMLAttributes<HTMLDivElement>, 'children'> {
  items: MenuEntry[]
  /** The area the menu is of. */
  children: ReactNode
  onOpenChange?: (open: boolean) => void
  /** Leaves the browser's own menu in place. */
  disabled?: boolean
  /** This menu's words, over those of the `VesselProvider`. */
  labels?: LabelsOf<'contextMenu'>
  ref?: Ref<HTMLDivElement>
}

/** How long a finger rests before the menu opens, ms, and how far it may slip, px. Safari on a phone has no
 * `contextmenu` event; where there is one, it comes sooner. */
const HOLD = 600
const SLIP = 10
/** The touches a context menu waits on, so that one around it doesn't open too. */
const taken = new WeakSet<Event>()

/** An area with a menu that opens where it is asked for. `className`, `style`, the layout props and native attributes go
 * on the area. What is only in such a menu many will never find: offer it elsewhere too. */
export function ContextMenu({
  items,
  children,
  onOpenChange,
  disabled,
  labels: own,
  ref,
  onContextMenu,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  onTouchEnd,
  ...props
}: ContextMenuProps) {
  const labels = useLabels('contextMenu', own)
  const area = useRef<HTMLDivElement>(null)
  const merged = useMergedRef(area, ref)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  const before = useRef<HTMLElement>(null)
  const finger = useRef<{ x: number; y: number; timer?: ReturnType<typeof setTimeout>; held?: boolean }>(null)
  useEffect(() => () => clearTimeout(finger.current?.timer), [])

  const p = useLayer(
    !!at,
    (open) => {
      if (!open) setAt(null)
      onOpenChange?.(open)
    },
    {
      at: at ?? undefined,
      offset: 2,
      anchor: area,
      focus: (l) => l.querySelector<HTMLElement>(MENU_ITEMS),
      back: () => before.current?.focus({ preventScroll: true }),
    },
  )
  const show = (x: number, y: number) => {
    if (!at) {
      before.current = document.activeElement as HTMLElement | null
      onOpenChange?.(true)
    }
    setAt({ x, y })
  }
  const lift = () => clearTimeout(finger.current?.timer)

  const { className, style, rest } = rootProps('vsl-context-menu', props)
  return (
    <>
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the area takes presses for what is in it; the menu key reaches it from there */}
      <div
        {...rest}
        ref={merged}
        className={className}
        style={style}
        onContextMenu={(e: MouseEvent<HTMLDivElement>) => {
          onContextMenu?.(e)
          lift()
          // One inside this one has opened its own.
          if (disabled || e.defaultPrevented) return
          e.preventDefault()
          // Some browsers give the keyboard's no place: then it opens under what has the focus.
          const r = (e.target as Element).getBoundingClientRect()
          const keys = !e.clientX && !e.clientY
          show(keys ? r.left : e.clientX, keys ? r.bottom : e.clientY)
        }}
        onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
          onPointerDown?.(e)
          lift()
          if (disabled || e.defaultPrevented || e.pointerType !== 'touch' || !e.isPrimary) return
          // One inside this one has taken the finger.
          if (taken.has(e.nativeEvent)) return
          taken.add(e.nativeEvent)
          const { clientX: x, clientY: y } = e
          const timer = setTimeout(() => {
            if (finger.current) finger.current.held = true
            show(x, y)
          }, HOLD)
          finger.current = { x, y, timer }
        }}
        onPointerMove={(e: PointerEvent<HTMLDivElement>) => {
          onPointerMove?.(e)
          const f = finger.current
          if (f && Math.hypot(e.clientX - f.x, e.clientY - f.y) > SLIP) lift()
        }}
        onPointerUp={(e: PointerEvent<HTMLDivElement>) => {
          onPointerUp?.(e)
          lift()
        }}
        onPointerCancel={(e: PointerEvent<HTMLDivElement>) => {
          onPointerCancel?.(e)
          lift()
        }}
        onTouchEnd={(e: TouchEvent<HTMLDivElement>) => {
          onTouchEnd?.(e)
          // The finger that opened the menu presses nothing.
          if (finger.current?.held) e.preventDefault()
          finger.current = null
        }}
      >
        {children}
      </div>
      {at && (
        <span {...p.root} className="vsl-context-menu__layer">
          <Menu
            {...p.layerProps}
            aria-label={labels.name}
            className="vsl-context-menu__menu"
            items={items}
            onClose={p.close}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key === 'Tab') p.close()
            }}
          />
        </span>
      )}
    </>
  )
}
