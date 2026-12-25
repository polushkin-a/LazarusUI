// A layer that opens next to its trigger, shared by Popover, MenuButton and Tooltip. Not part of the public API.
import { useControlled } from '@vessel-ui/core/react'
import { cloneElement, type ReactElement, type ReactNode, type RefObject, useEffect, useRef, useState } from 'react'
import {
  type LayoutChangeEvent,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  useWindowDimensions,
  View,
  type ViewInstance,
} from 'react-native'
import type { FloatAlign, FloatSide } from '@vessel-ui/core'
import { type FloatRect, placeFloating } from '@vessel-ui/core/internal'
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

/** Measures an anchor and a layer while `open`, and places one next to the other inside the safe area. */
export function usePlaced(
  open: boolean,
  { side, align, offset }: Pick<PopupProps, 'side' | 'align' | 'offset'>,
): Placed {
  const { width, height } = useWindowDimensions()
  const safe = useInsets()
  const anchor = useRef<ViewInstance>(null)
  const [at, setAt] = useState<FloatRect>()
  const [size, setSize] = useState<{ width: number; height: number }>()
  if (!open && (at || size)) {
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
  const area = { width: width - safe.left - safe.right, height: height - safe.top - safe.bottom }
  const spot =
    at &&
    placeFloating({ ...at, x: at.x - safe.left, y: at.y - safe.top }, size ?? { width: 0, height: 0 }, area, {
      side,
      align,
      offset,
      rtl: isRtl(),
    })
  return {
    anchor,
    at,
    spot: spot && { x: spot.x + safe.left, y: spot.y + safe.top, room: spot.room },
    size,
    maxWidth: area.width - 16,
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
  const { anchor, spot, size, maxWidth, onLayout } = usePlaced(open, { side, align, offset })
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
              style={{
                position: 'absolute',
                ...fromLeft(spot.x),
                top: spot.y,
                maxWidth,
                opacity: size ? 1 : 0,
              }}
            >
              {children(close, Math.max(spot.room, 160))}
            </View>
          ) : null}
        </Modal>
      ) : null}
    </View>
  )
}
