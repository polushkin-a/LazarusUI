// A layer that opens next to its trigger, shared by Popover, MenuButton and Tooltip. Not part of the public API.
import { useControlled } from '@unspoken/vessel-ui-core/react'
import { cloneElement, type ReactElement, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import {
  Keyboard,
  type LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native'
import type { FloatAlign, FloatSide } from '@unspoken/vessel-ui-core'
import { type FloatRect, placeFloating } from '@unspoken/vessel-ui-core/internal'
import { fromLeft, isRtl } from './base'
import { useInsets } from '../theme/insets'

/** Where and when a popup opens. */
export interface PopupProps {
  /** The button that opens it: an element that takes `onClick` (and `aria-expanded`), as every button here does. */
  trigger: ReactElement
  /** Controlled state; leave out and the popup keeps its own. */
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  /** Preferred side; flips when there isn't room. Default `bottom`. */
  side?: FloatSide
  /** Which edges line up. Default `start`. */
  align?: FloatAlign
  /** Gap to the trigger. Default 6. */
  offset?: number
}

/** Least distance of a layer to the edges, as `placeFloating` keeps it. */
const EDGE = 8

/** A place in the window. */
export interface Point {
  x: number
  y: number
}

/** What `usePlaced` gives; written out, as React Native doesn't export every type that is in it. */
interface Placed {
  anchor: RefObject<ViewInstance | null>
  /** Where the anchor is in the window. */
  at?: FloatRect
  /** Where the layer goes in the window; unseen until its own `size` is known, and with it its place. */
  spot?: { x: number; y: number; room: number }
  size?: { width: number; height: number }
  /** The widest the layer may be. */
  maxWidth: number
  onLayout: (e: LayoutChangeEvent) => void
}

/** How much of the window's height the keyboard covers, while `on`. */
function useKeyboard(on: boolean, height: number): number {
  const [top, setTop] = useState<number>()
  if (!on && top !== undefined) setTop(undefined)
  useEffect(() => {
    if (!on) return
    const open = (e: { endCoordinates: { screenY: number } }) => setTop(e.endCoordinates.screenY)
    // One that is up already (the text field before the trigger has the focus) sends no event.
    const up = Keyboard.metrics?.()
    if (up) setTop(up.screenY)
    const subs = [
      Keyboard.addListener('keyboardDidShow', open),
      // iOS: a keyboard that grows a row of suggestions.
      Keyboard.addListener('keyboardDidChangeFrame', open),
      Keyboard.addListener('keyboardDidHide', () => setTop(undefined)),
    ]
    return () => {
      for (const s of subs) s?.remove()
    }
  }, [on])
  return top === undefined ? 0 : Math.max(0, height - top)
}

/** Measures an anchor and a layer while `open`, and places one next to the other inside the safe area; with a `point`
 * the layer goes there instead. */
export function usePlaced(
  open: boolean,
  { side, align, offset, point }: Pick<PopupProps, 'side' | 'align' | 'offset'> & { point?: Point },
): Placed {
  const { width, height } = useWindowDimensions()
  const safe = useInsets()
  const anchor = useRef<ViewInstance>(null)
  const [measured, setAt] = useState<FloatRect>()
  const at = open && point ? { ...point, width: 0, height: 0 } : measured
  const [size, setSize] = useState<{ width: number; height: number }>()
  if (!open && (measured || size)) {
    setAt(undefined)
    setSize(undefined)
  }
  // Measured each time it opens, and again when the window turns or changes its size.
  useEffect(() => {
    if (!open) return
    let live = true
    anchor.current?.measureInWindow((x, y, w, h) => live && setAt({ x, y, width: w, height: h }))
    return () => {
      live = false
    }
  }, [open, width, height])
  // Placed inside the safe area, whose corner the numbers count from.
  const keyboard = useKeyboard(open, height)
  const area = { width: width - safe.left - safe.right, height: height - safe.top - Math.max(safe.bottom, keyboard) }
  const placed =
    at &&
    placeFloating({ ...at, x: at.x - safe.left, y: at.y - safe.top }, size ?? { width: 0, height: 0 }, area, {
      side,
      align,
      offset,
      rtl: isRtl(),
    })
  // Over a keyboard that covers its trigger, the layer stands right above it.
  const free = area.height - 2 * EDGE
  const spot =
    keyboard && placed && size
      ? {
          x: placed.x,
          y: Math.max(EDGE, Math.min(placed.y, area.height - EDGE - size.height)),
          room: at.y - safe.top > area.height ? free : Math.min(free, Math.max(placed.room, 160)),
        }
      : placed
  return {
    anchor,
    at,
    spot: spot && { x: spot.x + safe.left, y: spot.y + safe.top, room: spot.room },
    size,
    maxWidth: area.width - 2 * EDGE,
    onLayout: (e: LayoutChangeEvent) =>
      setSize({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height }),
  }
}

/**
 * The trigger, and while it is open a transparent modal with `children(close, room)` placed next to it; a press
 * outside, Android's back and Esc close it. `room` is the height free there.
 */
export function Popup({
  trigger,
  open: openProp,
  defaultOpen = false,
  onOpenChange,
  side,
  align,
  offset,
  children,
}: PopupProps & { children: (close: () => void, room: number) => ReactNode }) {
  const [open, setOpen] = useControlled(openProp, defaultOpen, onOpenChange)
  const { anchor, ...placed } = usePlaced(open, { side, align, offset })
  const close = () => setOpen(false)
  const own = trigger.props as { onClick?: (...a: unknown[]) => void }
  return (
    <View ref={anchor} collapsable={false}>
      {cloneElement(trigger as ReactElement<Record<string, unknown>>, {
        'aria-expanded': open,
        onClick: (...a: unknown[]) => {
          own.onClick?.(...a)
          setOpen(!open)
        },
      })}
      {open ? (
        <PopupWindow {...placed} close={close}>
          {children}
        </PopupWindow>
      ) : null}
    </View>
  )
}

/** The window of a layer that is open, with the layer where `usePlaced` puts it. */
export function PopupWindow({
  spot,
  size,
  maxWidth,
  onLayout,
  close,
  children,
}: Omit<Placed, 'anchor' | 'at'> & { close: () => void; children: (close: () => void, room: number) => ReactNode }) {
  return (
    // Its own window lies over the status bar too, as the measured position counts from the top of the screen.
    // iOS opens no modal while another one fades out: without the fade, a menu item can open a Dialog.
    <Modal
      transparent
      visible
      statusBarTranslucent
      animationType={Platform.OS === 'ios' ? 'none' : 'fade'}
      onRequestClose={close}
    >
      <Pressable accessible={false} tabIndex={-1} onPress={close} style={StyleSheet.absoluteFill} />
      {spot ? (
        <View
          accessibilityViewIsModal
          onAccessibilityEscape={close}
          onLayout={onLayout}
          style={{ position: 'absolute', ...fromLeft(spot.x), top: spot.y, maxWidth, opacity: size ? 1 : 0 }}
        >
          {children(close, Math.max(spot.room, 160))}
        </View>
      ) : null}
    </Modal>
  )
}
