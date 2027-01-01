// RN twin of web/components/contextmenu.
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { type GestureResponderEvent, Platform, View, type ViewProps } from 'react-native'
import type { LabelsOf, Theme } from '@unspoken/vessel-ui-core'
import { useLabels } from '@unspoken/vessel-ui-core/react'
import { InContextMenu, useT } from './base'
import type { MenuEntry } from './menuitems'
import { type Point, PopupWindow, usePlaced } from './overlay'
import { ScrolledMenu } from './popover'
import { boxStyle, handleProps, type StyleProps } from '../system'

/** How long a finger rests before the menu opens, ms, and how far it may slip. */
const HOLD = 500
const SLIP = 10
/** The touches a context menu waits on, so that one around it doesn't open too. */
const taken = new WeakSet<object>()

/** Where in the window a finger is; react-native-web passes the browser's own event on, which counts `page` from the top
 * of the page. */
function pointOf(e: GestureResponderEvent): Point {
  const n = e.nativeEvent
  const p = (n.changedTouches?.[0] ?? n) as { pageX: number; pageY: number; clientX?: number; clientY?: number }
  return { x: p.clientX ?? p.pageX, y: p.clientY ?? p.pageY }
}
/** What a browser tells of a right click. */
interface RightClick {
  clientX: number
  clientY: number
  currentTarget: unknown
  defaultPrevented: boolean
  preventDefault: () => void
}

/** ContextMenu: an area with a Menu that a long press opens under the finger, and a right click in the browser. A
 * button, a card or a row in it is not pressed by that. `style` and the layout props go on the area. What is only in such
 * a menu many will never find: offer it elsewhere too. */
export function ContextMenu({
  items,
  children,
  onOpenChange,
  disabled,
  labels: own,
  t: tp,
  ...box
}: {
  items: MenuEntry[]
  /** The area the menu is of. */
  children: ReactNode
  onOpenChange?: (open: boolean) => void
  disabled?: boolean
  /** This menu's words, over those of the `VesselProvider`. */
  labels?: LabelsOf<'contextMenu'>
  t?: Theme
} & StyleProps) {
  const t = useT(tp)
  const labels = useLabels('contextMenu', own)
  const [point, setPoint] = useState<Point>()
  const { anchor: _, ...placed } = usePlaced(!!point, { offset: 2, point })
  const finger = useRef<Point & { timer: ReturnType<typeof setTimeout>; held?: boolean }>(null)
  const lift = () => clearTimeout(finger.current?.timer)
  const end = () => {
    lift()
    finger.current = null
  }
  useEffect(() => lift, [])
  const show = (p: Point) => {
    setPoint(p)
    onOpenChange?.(true)
  }
  const close = () => {
    setPoint(undefined)
    onOpenChange?.(false)
  }
  const area: ViewProps = disabled
    ? {}
    : {
        onTouchStart: (e) => {
          lift()
          // Two fingers scroll or zoom.
          if (e.nativeEvent.touches.length > 1 || taken.has(e.nativeEvent)) return
          taken.add(e.nativeEvent)
          const p = pointOf(e)
          const timer = setTimeout(() => {
            if (finger.current) finger.current.held = true
            show(p)
          }, HOLD)
          finger.current = { ...p, timer }
        },
        onTouchMove: (e) => {
          const [p, f] = [pointOf(e), finger.current]
          if (f && Math.hypot(p.x - f.x, p.y - f.y) > SLIP) lift()
        },
        onTouchEnd: end,
        onTouchCancel: end,
        // The finger that opened the menu is the area’s from there on, not the button’s that it rests on.
        onMoveShouldSetResponderCapture: () => !!finger.current?.held,
      }
  const click = Platform.OS === 'web' &&
    !disabled && {
      onContextMenu: (e: RightClick) => {
        lift()
        if (e.defaultPrevented) return
        e.preventDefault()
        // Some browsers give the keyboard’s menu key no place: then it opens under the area.
        const r = (e.currentTarget as { getBoundingClientRect: () => DOMRect }).getBoundingClientRect()
        const keys = !e.clientX && !e.clientY
        show(keys ? { x: r.left, y: r.bottom } : { x: e.clientX, y: e.clientY })
      },
    }
  return (
    <View {...handleProps(box)} {...area} {...click} style={boxStyle(box)}>
      <InContextMenu.Provider value={!disabled}>{children}</InContextMenu.Provider>
      {point ? (
        <PopupWindow {...placed} close={close}>
          {(done, room) => <ScrolledMenu items={items} room={room} onClose={done} t={t} aria-label={labels.name} />}
        </PopupWindow>
      ) : null}
    </View>
  )
}
